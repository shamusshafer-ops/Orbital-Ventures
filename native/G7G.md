# G7g — live proximity operations and physical soft capture

**2 January 2027 · optional native flight study, Windows x64.** The new
close-approach lab extends G7f without replacing the G6d career bridge,
G5b historical rendezvous lab, or any earlier native or HTML system.

## Try it
1. Extract the entire ZIP to a fresh directory. Launch OrbitalFlight.exe.
   Select 3D flight lab, stock hull, frozen career weather, automatic
   staging and all engines. Ignite (E), then fly to actual insertion.
2. Maneuver lab → Rendezvous lab. Use the default inclined satellite,
   1800 s horizon; preview intercept, execute, coast to waypoint.
   Preview velocity match and execute. Do not back out to the launch scene.
3. Once matched behind the target, select **Open close-approach lab**.
   This opens only for live, safe, trailing orbits between 510 m and 3 km,
   rotating-frame drift ≤0.3 m/s, and available fuel. Same actual state,
   epoch, attitude, vehicle, target, fuel and history.
4. **Approach · 100 m**, wait for hold; **Approach · 20 m**, wait for hold.
   The actual approach is integrated, not repositioned by the buttons.
   Warp selection caps automatically near contact; stationkeeping
   continues when resumed and consumes fuel. Space pauses/resumes.
5. **Arm soft capture / dock assist** begins the final approach when
   eligible. Read port gap, alignment, closing speed and offset.
   The top viewport renders the original upper-stage meshes, with a
   target-centred floating origin and the actual stage orientation.
   The bottom plot shows actual port-centre lateral offset. Gold ring
   is the acceptance tolerance; cyan marker is the measured port.
   Both displays are read-only representations of double-precision state.
6. Optional **Manual translation**: W/S forward/back along track,
   A/D negative/positive radial, Q/E negative/positive orbit normal.
   Attitude tracking remains automatic. Keys command thrust (not
   velocity); release stops translational thrust, not accumulated motion.
   Manual flight is 1×. Arm manual capture separately at eligible
   stand-off; docking gates still apply. Hold disarms capture.
7. **Abort / retreat [X]** disarms capture and actively retreats to a
   measured stand-off ≥620 m (or farther if already distant). Return to
   rendezvous is available outside the 510 m entry buffer, retaining
   exact craft and target state. Terminal contact or safety events stop
   the training scenario; New launch starts a fresh run.

## Physical model and explicit assumptions
- Actual inertial gravity on the chaser and independent analytic target
  orbit. Target RTN relative point velocity includes changing frame and
  chaser attitude rotation. Attitude reference tracks this rotating frame.
  Target is an assumed 18,000 kg, cylindrical training vehicle, not a
  launched career asset; its mating port is at -4.62 m along target track.
- The current upper stage gets an assumed massless nose adapter 0.30 m
  above its visible geometry. Existing propellant is used for separated
  idealized body-axis translation and attitude pairs: 250 N jets, up to
  500 N per translational axis, Isp 220 s. Translational resultant passes
  through changing CG; bounded RCS reaction couples use actual inertia
  and existing effective arms. Not a specific real thruster installation.
- The 20 Hz explicit midpoint integrator updates position, velocity,
  attitude, body angular velocity, mass/inertia and propellant. Automatic
  flight uses measured relative position/velocity, rotating-frame feed
  forward, finite acceleration and decreasing approach-speed caps.
  The main engine is inhibited. No position/velocity teleportation.
- Contact detected at the first port-plane crossing by root subdivision.
  Gates: lateral offset ≤0.25 m, pitch/roll mismatch ≤5 degrees, angular
  speed error ≤0.02 rad/s, closing 0.02–0.25 m/s, lateral velocity ≤0.08
  m/s, and capture armed. Equal/opposite point impulse uses both bodies'
  masses and effective rotational inertia. On soft capture the common
  point velocity difference is arrested; rejected contact uses normal
  restitution 0.25, no friction impulse. No pose snap. Momentum closure
  is checked; the target's post-impact velocity/rotation is recorded.
- The target core clearance is a simplified sphere/capsule proxy; orbit,
  fuel depletion, range and corridor violations terminate the lab. Solar
  panels and training adapter are illustrative, not collision meshes.
  No contact damage, compliant multi-step hardware, hard docking latch,
  combined spacecraft propagation, resource transfer, or career changes.
  Simulation stops at the first contact. This is a step toward true
  multi-body docking, not a complete docking system.
- Windows desktop graphics, performance, and manual control feel await
  owner testing. All other platform exports are internal verification.

## Verification
See G7G-CHECKS.json and G7G-TEST-REPORT.md in the package (and native evidence).
Use the command line:
```powershell
(Start-Process .\OrbitalFlight.exe -ArgumentList '--headless','--','--g7g-check' -Wait -PassThru).ExitCode
(Start-Process .\OrbitalFlight.exe -ArgumentList '--headless','--','--g7g-ui-check' -Wait -PassThru).ExitCode
```

A good next progression after owner verification is persistent soft-dock
coupling and a hard-latch/undock model with post-contact mass/inertia,
then durable career support for on-orbit assets.
