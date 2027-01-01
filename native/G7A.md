# G7a — three-dimensional atmospheric flight physics

**1 January 2027 · experimental branch only · first-stage flight range.**
G6d's browser career bridge remains the authoritative career workflow. G7a
adds a separate 3D physics lab to its native launch screen. No job/result
schema, browser companion, original HTML production file, existing flight
solver, or orbit/rendezvous/lander scene is replaced.

## Try it

Extract the complete Windows x64 package, open OrbitalFlight.exe, and click
**3D flight lab** beside Career job. Select the stock or asymmetric rocket,
then Calm, Frozen career wind, or 25 m/s crosswind. The frozen wind loads the
original G6d slot-1 profile for the selected design, including both components
of the seeded wind; no career transaction is involved.

* E ignites/cuts off the engines. R resets. Space pauses. Warp changes elapsed
  simulation time, not the integrator step (10 ms).
* A switches from programmed ascent to manual attitude hold. W/S commands
  pitch, D/F commands cross-track tilt, Q/Z commands roll. These are target
  attitude commands to a closed-loop controller, not raw actuator commands.
* Select Engine 1 out at 20 s to physically lose one of six actual nozzles.
  A five-engine cluster still burns propellant at its corresponding reduced
  rate. The control system can compensate within its physical gimbal cone.
* C cycles oblique, cross-track and side views. Check crossrange, incidence,
  pressure, attitude, rates, engine status, COM and torque telemetry. The
  experiment terminates at first-stage burnout, a load-limit crossing,
  ground impact, or the study time limit. Return to career launch restores
  the regular G6d/G5 interface; the lab never exports an .ovresult.

The browser bridge remains the root Career_Bridge_Lab.html and the G6d
procedure in G6D.md remains valid. The 3D lab button is locked whenever a
career job is loaded, including during deterministic faults.

## What physically changed

| Capability | Existing G6d authority | Independent G7a lab |
|---|---|---|
| Translation | Double-precision 2D radial/downrange | Double-precision 3D Earth-centred inertial position/velocity |
| Rotation | One planar angle/rate | Unit quaternion, angular velocity on all three body axes, Euler rigid-body dynamics |
| Winds | Along-track projection | Both actual analytic wind components, at full rotating-Earth local frame |
| Mass | Browser-compatible planar approximation | Full symmetric inertia tensor with off-axis products, mass redistribution from exact exported attachment centers |
| Aerodynamic loading | Planar distributed forces | Mach-dependent drag, 3D local crossflow at hull/attachment stations including angular-velocity contribution |
| Propulsion | Stage-level thrust/gimbal | Pressure-dependent stage thrust divided among actual main nozzles, force and moment per lever arm; radial gimbal cone, torque allocation |
| Failure | Original frozen full-stage loss | Separate sandbox: single main nozzle shutdown at exact T+20 s, reduced mass flow and asymmetric thrust |
| Navigation | Existing complete orbit and handoffs | First stage only; no authoritative staging or native career settlement |

Numerical state is independent of Godot rendering. Earth's actual angular
velocity vector is tilted into the 28.5-degree launch frame. Gravity is
central, atmospheric relative velocity subtracts Earth rotation and both
local wind components. Existing atmosphere, thrust-versus-pressure, Mach
drag curves and experimental load envelope are reused. Body axes follow the
imported rocket (+Y nose); flight coordinates use +X east and +Z south at
launch. The rendered transform is local to the COM, not the Earth centre.

Rigid-body angular acceleration is I^-1(torque - omega × I omega). Core
cylinders use the existing longitudinal mass distribution; side equipment
dry/propellant mass is first subtracted from core totals and then placed at
its exported physical mass centre. Their self-inertia is approximated as
point masses. Total mass remains exact; the asymmetric COM differs
intentionally from the old browser-compatible approximation. A normalized
quaternion midpoint method at 100 Hz advances attitude and SO(3) orientation.
Allocation solves a regularized least-squares torque request for each
available nozzle, clamps each actual gimbal direction to the hardware cone,
then computes true nonlinear force and torque. The pad reacts to weight and
holds orientation until thrust lifts the vehicle.

## Evidence

See `evidence/01c229d/g7a-checks.json` for measured values, reference
fingerprints, and unchanged career results.

- Matched nonrotating stock vertical case (with lateral aero/steering
  suppressed to match the existing reference): altitude, speed and propellant
  agree against the existing browser-calibrated solver at 5–100 s.
- At T+55 s, fixed-Earth +25 and -25 m/s crosswind tests drift -525.396 and
  +525.396 m respectively; vertical altitude and speed match.
- Fixed-inertia torque-free attitude energy/angular momentum and an independent
  180 s 3D gravity-only circular coast are checked.
- Full tensor positive-definiteness, inverse, mass ledger, symmetric neutral
  thrust, three-axis commanded torque, gimbal limits, failure event timing,
  thrust/propellant reduction, and manual 4° pitch / 3° cross-track tilt /
  15° roll are independently checked.
- In the full rotating-Earth frozen wind case, halving the nominal 10 ms
  integration step to 5 ms changes final altitude by about 2.18 m, speed by
  0.0152 m/s and crossrange by 0.0044 m. This is numerical convergence, not
  validation against real flight test data.

| G7a automated first-stage case | Burnout (s) | COM altitude (km) | Ground-relative speed (m/s) | Crossrange (m) | Peak Q (kPa) |
|---|---:|---:|---:|---:|---:|
| Stock calm | 107.87 | 98.33 | 2849.2 | 71.6 | 56.32 |
| Stock frozen strong wind | 107.87 | 94.87 | 2876.7 | 334.9 | 54.37 |
| Asymmetric frozen wind | 133.46 | 60.32 | 3331.6 | 269.6 | 47.82 |
| Stock frozen wind, engine 1 out | 125.47 | 90.23 | 2839.8 | 533.4 | 40.51 |

These different flight paths illustrate the new model, not an orbit-success
claim. An engine-out case that burns longer is a physically different
trajectory, not a career reward or guaranteed survival.

## Limits and next physics gates

The rocket is rigid, with lumped geometry-based aerodynamic coefficients
(not CFD/a wind tunnel model), no pitch-dependent axial drag refinement,
no tank slosh, structural flex, individual tank feed plumbing, differential
vernier/fin/RCS actuation, nozzle servo lag, exhaust swirl, or local gravity
harmonics. Variable inertia follows a quasi-static drain assumption; ejected
propellant carries local rotational momentum and internal mass transfer
reaction/slosh is not resolved. Only the six main nozzles are powered in G7a;
all side equipment remains included in mass/visuals. This is not a
prediction of real launch vehicle performance.

A first-stage stop is intentional. Next extend this exact 6-DOF state into
conservative stage separation, fairing jettison and independently rotating
debris, then upper-stage guidance and continuous 3D orbit handoff. Validate
the new output against the existing contract in shadow mode, preserving
the production career authority until separate acceptance gates pass.
Windows and Firefox interactive verification remain the owner's desktop test.

## Reproduction

Build with Godot 4.8 mono and .NET 10, then:
```
Godot --headless --path native/godot -- --g7-check
Godot --headless --path native/godot -- --g7-ui-check
```
Export Windows Desktop and Linux. Compare PCK and managed Range.dll, test
the Windows PCK/assembly against Linux host, replay previous paired jobs
via `--g6-ui-check JOB PROGRAM RESULT`, compare each result byte-for-byte,
and run the original G6d browser worker harness. No actual Windows graphics
driver or browser GUI is exercised by these tests.
