# G4b — powered ascent range

**1 January 2027 · experimental planar flight, owner review required.** Builds on G4a, source-pinned at `01c229da6d460ff7797189dfcfc7f46462d09f23`. Claude's HTML development can continue on main; none of the production files or saves are changed. G3 remains available unchanged.

## Launch and fly

Extract the complete Windows archive to a fresh directory. Run AscentRange.exe. No Godot installation is required. The original two-stage satellite launcher opens on an illustrative ground pad. Click **Ignite [E]**. The Program mode begins vertically, pitches over gradually, follows the flight path under aerodynamic constraints, separates the spent first stage, ignites the second stage after a two-second delay, releases the fairing in sufficiently thin air, and ends at upper-stage burnout. Select the asymmetric design or the deterministic along-track wind before a new flight. Changing the vehicle or wind resets the flight.

| Control | Action |
| --- | --- |
| E / Ignite | Engine on or off; available liquid engine can restart |
| Space / Pause | Freeze or continue simulated time |
| A / Program or Manual | Switch between programmed flight and pilot pitch commands; manual mode also disables auto staging and fairing release |
| Left/right | Change commanded pitch in manual mode; actual pitch depends on available torque and inertia |
| S / Stage | Separate stage one above 150 m COM altitude; may release remaining fuel with it. Upper engine lights after two seconds |
| F / Fairing | Release fairing above 150 m; an early release may increase drag |
| 1x, 5x, 10x, 25x | Select simulation rate; all use fixed numerical step, not a larger step |
| C, right mouse drag, wheel | Change camera target, orbit, zoom |
| R / Reset | Restore vehicle, fuel and state |
| Rocket lab / Lunar flight | Return to G4a or G3 |
| Esc | Exit |

The two supplied engine families are fixed-thrust in this game's source. They cannot throttle continuously; the throttle control is disabled for them. The model supports a validated minimum throttle for future compatible engines. The telemetry shows COM altitude (therefore about 10 m on the pad), ground-relative speed and range, Mach, mass, active fuel, flow, acceleration, Q, pitch, angle of attack, gimbal, load envelope and events. On a real display at higher zoom or smaller window sizes, check that the three panels remain readable. Faster time modes are intentionally capped by a per-frame work budget; on a slow machine actual acceleration may be below the selected factor.

## What is simulated

- Independent double-precision inertial XY state: inverse square central gravity, Cape-like along-plane rotation at 28.5 degrees latitude, atmosphere rotating with the Earth, and projected wind. Godot renders in a local origin relative to the vehicle, so large inertial coordinates never enter the rendered craft.
- Browser's standard-atmosphere layers and density interpolation, Mach-dependent drag curve, pressure-dependent thrust and Isp, fixed engine capabilities and actual masses. Fuel is integrated at each 0.02-second midpoint step; event steps shorten for dry tanks and engine ignition. The optional wind is the *along-track component* of a pinned browser wind profile, not its transverse wind. Vehicle aerodynamic loads use the browser's slender-body slope and eight cross-flow segments.
- Rigid planar attitude from aerodynamic moments, current pitch inertia, engine gimbal range and off-axis thrust moment. Program uses a bounded PD controller around desired pitch; it does not teleport or kinematically set attitude. Manual keys command pitch, rather than directly setting a rotation. A normal programmed flight is not an optimized orbit insertion.
- Stage separation computes each independent body's center of mass and rotational velocity from the assembled state. A 2 m/s relative axial impulse is an explicit prototype assumption; upper/lower impulses are equal and opposite. Detached lower stage remains a separately propagated object with gravity and drag. Fairing halves have opposite separation velocities and their own trajectories. Flight data and rendered mesh ownership both change; no cosmetic-only stage removal.
- Ground constraint before liftoff; simplified impact termination. The source hull Q-times-AoA envelope terminates active flight when exceeded, rather than claiming an accurate structural breakup. Fairing early release marks the altered drag state. The two-stage reference stack has no booster, drop-tank or crew support in this range.

## Evidence

The capture script runs the original `fmFly` point-mass solver against the G4a standard package in still air, zero rotation, kick zero and 0.02 s. It also samples the original deterministic weather code. The two independent reference captures match byte-for-byte. The independent native vertical reference disables attitude torque and uses zero rotation so it is comparable; it starts at the actual COM height and uses the atmosphere at that physical altitude, rather than the browser point at pad level. The comparison subtracts its initial COM height for the altitude trace. It is not a claim that two different flight models have identical trajectories.

| Metric (0–100 s, standard vertical fixture) | Maximum absolute difference |
| --- | ---: |
| Altitude | 12.67 m |
| Speed | 0.194 m/s |
| Fuel | 0.978 kg |
| Dynamic pressure | 74.1 Pa |
| Stage-one burnout/separation time | 0.00112 s |

Native assisted runs use physical attitude dynamics and rotating Earth. These are outcomes, not targeted orbits.

| Native fixture | Weather | First separation (s) | Upper burnout (s) | Peak Q (kPa) | Burnout COM altitude (km) | Ground-relative speed (km/s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Standard | Calm | 107.87 | 535.12 | 56.34 | 1,190.24 | 6.92 |
| Standard | Wind | 107.87 | 535.12 | 56.16 | 1,146.64 | 7.03 |
| Asymmetric | Calm | 133.46 | 560.70 | 50.27 | 238.56 | 9.50 |
| Asymmetric | Wind | 133.45 | 560.70 | 50.38 | 232.61 | 9.50 |

The standard calm case repeated with a 0.01 s step differed at burnout by 24.03 m altitude, 0.059 m/s speed and less than 1 microsecond in time. The full runs conserve the aggregate vehicle, fuel and discarded mass ledger to less than 0.005 kg and have separation linear-momentum residual below 0.1 kg·m/s and COM residual below 0.1 mm; these check the implemented ledger, not hardware separation performance. The test also checks manual pitch response, engine cutoff/restart, early stage separation with retained fuel and the ignition delay. The scene test checks independent mesh ownership, exhaust/nozzles and reset, not GPU rendering.

## Release regression

[Machine-readable check evidence](evidence/01c229d/g4b-checks.json). Both Windows and Linux x64 exports completed, with identical PCK bytes and managed Range.dll. The native check results match byte-for-byte in the editor and both release packs hosted on Linux. The scene check and G4a two-vehicle/custom-package tests passed from the Windows pack. All 15 G3 lunar results exactly match G4a and G3; G2 (1,428 samples) and G0–G1 (six cases and Jolt gravity) remain passing. The Windows executable architecture and runtime dependencies were verified, but direct Windows GUI rendering was not available.

## Deliberate limits

This is a **planar vertical/downrange simulation**, not full 6-DOF. Roll, cross-track wind, yaw coupling, aerodynamic fin/vernier/jet forces, detailed inertia tensor, variable-mass momentum flux and slosh, structure flex and breakup, aerodynamic interference between stages, contact and collision of detached pieces, heating and payload damage, reliability systems, and ignition hardware constraints beyond the simple interlock are not fully modeled. Debris drag and angular propagation are simplified; angular momentum of separation is not certified. There is no orbit capture, target-perigee guidance, circularization or transfer to a career save. The program runs until burnout, which is **not proof of a successful orbit**. The launch pad and plume visualization are illustrative; the imported meshes are unchanged. Godot's Jolt backend remains used for the separate G3 landing experiments, while ascent uses the custom large-scale force integrator.

G5 should build an accurate orbital-target guidance/coast/circularization layer and 3D state handoff; a further engineering pass should introduce yaw/roll, actuator limits and aerodynamic hardware before we treat this as production flight. Do not remove or replace the existing HTML model.

## Reproduce

From experiment root, with Godot 4.8 .NET and .NET 10 SDK:

```sh
node native/reference/export-g4b.cjs ../ov-g4-ref ../g4b-repeat.ovdata
cmp native/godot/ascent/reference.ovdata ../g4b-repeat.ovdata
cd native/godot
dotnet build Range.csproj
godot --headless --editor --import --path .
godot --headless --path . -- --g4b-check
godot --headless --path . -- --g4b-ui-check
godot --headless --path . -- --g4a-check
godot --headless --path . -- --g2 --smoke-test
godot --headless --path . -- --g01 --smoke-test
godot --headless --fixed-fps 200 --path . -- --benchmark
```

Owner review: fly a standard programmed launch at 1x, then use 10x or 25x to watch stage separation/upper ignition/fairing release. Reset, try manual pitch and engine cutoff, compare the second stack and wind, and check G3 bounce through Lunar flight. Review desktop performance separately. Windows native execution and graphical inspection are still owner checks.
