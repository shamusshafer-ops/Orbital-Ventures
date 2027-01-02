# G5b — orbital rendezvous and docking range

**1 January 2027 · G5a owner-verified; G5b prepared for owner Windows review.**
This is an isolated native experiment, not a port of career state. The original browser game, source assets, save formats and Claude's development remain untouched.

## Owner test

Extract the entire Windows x64 archive into a new folder and run **OrbitalFlight.exe**. Select **Rendezvous lab** on the launch screen, or **Rendezvous** in the orbital view. The latter creates a synthetic training pair in a circular orbit using the live session's radial direction and orbital plane, altitude clamped to 180–1,000 km, and reference epoch. It does not represent a launched capsule, station deployment, or production craft. Returning via **Orbital flight** restores the exact underlying G5a session without consuming its time or propellant. From the launch-screen standalone lab, Orbital flight opens the existing practice orbit.

1. The default **Far intercept · 1 km** is initially paused. Press **Plan intercept · 600 s**. Watch the finite departure burn, ballistic transfer and intercept brake. Warp begins at 50× and is capped to 5× within 60 m and 1× within 5 m. Flight pauses at the stand-off hold; press **Dock assist** or take over manually. At the hold, the model is still drifting very slightly; hold mode corrects relative velocity when running. The 600 s intercept prediction is a target, not a guarantee of exactly 600 s elapsed.
2. In **Close approach · 35 m**, press **Dock assist**. Use **Camera** or C to switch between external and port views when within 100 m. Follow gap, closure, lateral offset, slip, tilt, alignment instrument and RCS fuel. A successful soft capture stops the simulation.
3. Try **Fast contact · 2.5 m** and **Run** without assistance. The latch rejects excessive closing speed and the chaser rebounds; the target takes the opposite impulse. Use **Brake** or **Abort**, or reset and retry. Abort cannot prevent an already unavoidable impact; it inhibits capture until Dock assist or reset. A hit above 1 m/s marks the port damaged. Crossing the aft docking plane outside the ring stops the experiment as an unmodeled hull-risk boundary rather than passing through the station.
4. Manual: select **Manual** and hold W/S forward/back, A/D right/left, R/F up/down, arrow keys yaw/pitch (also hold the onscreen controls). Fine jets reduce translation thrust to 25%. **Brake** matches velocity in the rotating target frame. Space pauses/resumes. Manual input overrides guidance and selects 1×. Focus loss pauses and releases held controls. Reset restores the selected fixture; selecting a scenario resets it too.

The original G5a orbital launch, maneuvers and earlier flight/rocket/lander scenes remain accessible. The new meshes are original synthetic training geometry built at metre scale from the owner's pinned capsule and station dimensions, not imported Blender spacecraft or full station module assets. At kilometre distance the actual vehicles are small; use numerical relative telemetry before the port camera becomes available.

## Engineering model

- Independent double-SI ECI position/velocity states and central inverse-square Earth gravity, integrated at fixed 0.05 s RK4. RCS force is finite and uses a mass-flow ledger; translation maximum 320 N, nominal chaser dry mass 3,000 kg plus 150 kg propellant, target mass 18,000 kg, Isp 220 s. These hardware values are prototype assumptions, not production definitions. Propellant flow is limited to available fuel, including equivalent two-axis attitude torque fuel at a 1.5 m effective lever arm.
- Relative navigation uses target radial/along-track/normal axes and subtracts rotating-frame angular velocity from inertial velocity difference. Analytic Clohessy–Wiltshire targeting estimates a rendezvous velocity using a 600 s horizon; autopilot performs **finite** departure thrust, coasts on the nonlinear orbits, brakes to a 30 m hold. Final approach separately controls measured port gap, lateral offset, velocity, yaw and pitch. The actual trajectories are never replaced by the linear prediction.
- Two-axis attitude servo has finite angular rate and torque (140 N·m per axis, 4,200 kg·m² nominal axis inertia). It works in the target rotating frame and assumes ideal LVLH tracking of the target and associated background attitude control; it is **not** a full inertial quaternion rigid-body, RCS thruster allocation, roll/keying or angular momentum model. Port position and velocity account for relative pointing and angular rates.
- Original orbit-dock.js at 01c229da6d460ff7797189dfcfc7f46462d09f23 supplies capsule nose 2.67 m, station nose 4.62 m, ring contact radius 0.9 m, inclusive latch thresholds: 0.03–0.35 m/s closure, ≤0.25 m lateral offset, ≤0.10 m/s slip, ≤5° tilt, >1 m/s port damage. The native gate uses actual tip velocity instead of centre-translational velocity. The isolated Node harness reproduces original judge categories, including both inclusive boundaries, without launching or editing the HTML game.
- Ring-plane crossing is isolated within a fixed integration substep by bisection. Translational impulses equal/opposite on both bodies; no positional snap, velocity reset or infinite-mass target. Coefficient of restitution 0.30 is assumed for rejected contact; acceptable capture applies zero-restitution normal impulse and terminates the training scenario. Abort inhibits latch. No post-capture joint, assembly propagation, actual structural failure, angular contact torque, target attitude motion, arbitrary hull collision or Jolt collision solution yet. This is a local axisymmetric docking proxy; a dedicated Jolt/contact mechanics study is warranted before real integration.

## Measured results

See [browser judge](evidence/01c229d/g5b-browser-contact.json) and [native release evidence](evidence/01c229d/g5b-checks.json).

| Case | Result |
| --- | --- |
| 600 s unpowered initial relative drift | Difference vs independent analytic Kepler solution under 0.1 micrometre; CW approximation differs from exact relative position by 0.066757 m |
| Far transfer | 642.600 s to stand-off, 535.150 s ballistic coast, 19.900 s departure RCS; gap 29.696673 m, offset 0.151271 m, centre speed 0.034724 m/s; 10.622618 kg spent |
| Continue to capture | 712.501 s total time, 0.120000 m/s closing, 0.001339 m lateral offset; 14.001568 kg spent |
| Close approach (0.05 s) | Capture at 77.35309 s, 0.1200000 m/s, 4.3070778 kg |
| Close approach (0.025 s) | Capture at 77.35000 s, 0.1200000 m/s, 4.3031375 kg |
| Rejected 0.65 m/s | 0.195 m/s outward rebound; no latch |
| 1.25 m/s | Damaged port, 0.375 m/s outward rebound; no latch |
| Offset / tilt / slip / too slow | Each rejects as in original judge; nonzero rebound |
| Late abort | Cannot avoid initial contact, capture inhibited, rebound; safe abort holds clear |
| Manual / empty tank | Translation and attitude consume fuel independently; zero fuel produces zero thrust |

Contact linear-momentum discrepancy below 0.0001 kg·m/s (observed approximately 1.5e-8 or zero); fuel ledger checked against starting/ending propellant and summed translation/attitude mass flow. Tests verify idealized model mechanics, not real-world docking accuracy.

## Build and verify

From repository root, use the pinned browser capture:
- node native/reference/export-g5b.cjs ../ov-g4-ref /tmp/g5b-browser.json
- cmp /tmp/g5b-browser.json native/evidence/01c229d/g5b-browser-contact.json

From native/godot, build Range.csproj with dotnet and import with Godot headless editor. Run headless with user arguments --g5b-check, --g5b-ui-check, --g5b-handoff-check. Existing regression and release commands: see G5.md.

Windows x64 and Linux release are separate; portable Windows package includes the matching .NET runtime. Headless scene and data pack checks do not replace owner desktop graphical verification, including port camera, input and display at 1366×768 and 1920×1080. No merges or changes to main. Stop for owner review before the next phase.

### Release verification

Both exports produced identical PCK and managed DLL bytes. All 15 G5b numerical records agree exactly between the editor, Linux release and Windows pack hosted by the matching Linux executable. Both the 3D scene/assist/reset check and actual ascent-to-orbit-to-training-to-unchanged-orbit handoff passed on the release. The deferred layout minimum measured 970 × 686 inside a 1366 × 768 viewport. G5a (10 records), G4b (8 records), G4a (2 records), and all 15 G3 landing records exactly match the previous build; G4a custom package, G2 replay (1,428 samples), and G0–G1 Jolt gravity smoke tests passed. Windows PE x64 and runtime components inspected; Windows desktop rendering and performance still need owner verification.
