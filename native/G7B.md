# G7b — multistage 6-DOF flight and independently released bodies

**2 January 2027 · isolated experimental branch · G7a desktop verified by owner.**
The existing G6d G5 orbital career workflow remains authoritative. G7b opens
from the **3D flight lab** button; the G7a first-stage lab remains available
from the new scene. Neither sandbox exports a career result.

## Try the new study
- Extract the entire Windows package to a fresh directory. Start
  OrbitalFlight.exe, select 3D flight lab. Use stock or asymmetric vehicle,
  calm, frozen campaign wind, or constant crosswind, and optional engine 1 out.
- Automatic staging is default. E ignites, Space pauses/resumes. 1x–40x
  simulation warp; the rocket still integrates at 100 Hz. Pause at release is
  enabled by default so the two transitions can be inspected. Disable it for
  an uninterrupted run, or resume with Space. C cycles camera angles
  (including wide); T tracks rocket, lower stage and both individual fairings.
- Manual staging: select Manual staging before launch. E cuts first-stage
  thrust, X separates (only after liftoff, cutoff, and at least 150 m altitude).
  At burnout the intact stack coasts until commanded apart. Upper ignition
  requires at least a two-second delay and at least 1 m positive axial gap
  measured between mating-plane centers. E ignites. J releases fairing only
  above 85 km and when q x airspeed <= 1135 W/m² (the existing empirical gate).
- A switches programmed gravity-turn/manual attitude. W/S pitch, D/F tilt,
  Q/Z roll. The one upper nozzle has no independent roll authority; commands
  remain physically constrained by the available gimbal torque. At upper
  burnout or loss the study stops. It does not yet target a stable orbit.
- Return to career launch and use the unchanged root Career_Bridge_Lab.html
  for the G6d career test. Neither G7 mode is accessible during a career job.

## Model
All bodies use double-precision Earth-centred inertial position and velocity,
body-to-inertial quaternion and body angular velocity. Stage transition uses
the G7a physical ledger: current upper assembly mass and full inertia are
calculated; remaining lower mass and inertia are exactly partitioned using
the parallel-axis theorem. Any residual fuel stays with its lower stage.
The visual datums coincide at the instant of separation. Each child inherits
the parent rotation and tangential velocity at its new COM. The separation
spring applies opposite axial impulses at the actual decoupler plane, adding
2 m/s of relative axial speed. Their lever arms can add angular velocity in
the asymmetric case. This impulse is an explicit experimental assumption,
not measured decoupler hardware data.

Each fairing mesh spans one transverse half of the original fairing. Its
mass is exactly half of the exported original hood mass (2 kg each in the
pinned design). Two equivalent half-cylinder inertia tensors are computed,
with off-axis COMs; together with the bare core they recompose the prior
tensor. Each is kicked outwards by 2 m/s at a common illustrated spring
point above its COM, producing opposing panel spin and a core reaction.
The added spring energy is recorded rather than falsely conserved.

Separated lower stage and fairings integrate independently under central
gravity, rotating atmosphere, both wind components and distributed local
axial/lateral drag. Local angular velocity affects station airflow and
therefore aerodynamic torque. Passive-body substeps respond to angular
motion and acceleration; their mass remains fixed. Actual imported meshes
are allocated to the appropriate live/debris bodies, with floating origin
rebased to the camera target. Surface contact uses a point-COM impact stop
which rotates with Earth, not a solid-body terrain solver.

Upper-stage flight uses the G7a 6-DOF dynamics with its own engine, actual
nozzle location, mass, inertia, fuel and aerodynamic stations. Retained
core/payload geometry determines exposed aero height after fairing release.

## Verification
See G7B-CHECKS.json in the Windows ZIP or evidence/01c229d/g7b-checks.json in
the repository. Tests include both designs, full/40%/empty lower propellant,
full/60%/empty upper propellant and nonzero attitude on all axes; COM, tensor,
mesh-datum, linear/angular-momentum and spring energy checks; early manual
staging and residual fuel; delayed measured clearance; both fairing halves;
full two-stage studies in calm, frozen weather, asymmetric weather and
engine-out. Numerical half-step test evaluates upper burnout convergence.
Separate controlled low-altitude tests verify point-impact behavior for
each debris type. These are not high-speed reentry validation.

## Measured two-stage flight results

| Case | Stage 1 burnout (s) | Gap at upper ignition (m) | Fairing release (s) | Upper burnout (s) | Upper burnout altitude (km) |
|---|---:|---:|---:|---:|---:|
| Stock calm | 107.874 | 4.001 | 112.250 | 535.121 | 1304.375 |
| Stock frozen wind | 107.872 | 4.001 | 113.950 | 535.119 | 1156.137 |
| Asymmetric frozen wind | 133.455 | 4.128 | 190.990 | 560.702 | 406.556 |
| Stock frozen wind, engine out | 125.473 | 4.003 | 136.520 | 552.721 | 687.024 |

For the 12 spinning-body breakup checks, worst absolute linear and angular
momentum residuals were 3.26e-8 N s and 2.40e-5 N m s; the mass closure
over the powered studies was within 1.24e-7 kg. Stock manual early stage
release at T+70 s retained 33,124.87 kg of unburned lower propellant and
showed 3.421 m axial clearance after 2.001 s. Halving the 10 ms step shifted
frozen-wind upper burnout altitude by 84.67 m over 1156 km, speed by
0.221 m/s, and fairing release by 5 ms. Numerical comparison alone does
not validate real aerodynamic accuracy.

## Boundaries
The original G7a first-stage physics path and existing career-authority code
remain intact. The upper gravity turn is not an orbit targeting controller;
a high burnout altitude is **not** proof of a stable orbit. G7c should target
a defined orbit, validate continuous inertial handoff, and work toward
shadow comparison with career results. No collisions between bodies,
plume impingement, reentry heating/breakup, tank slosh, flex, fuel-feed
transients, realistic fairing shell coefficients, or confirmed physical
decoupler performance are modeled. Actual high-speed debris reentry has not
passed a full end-to-end qualification; visual study ends at rocket burnout.
Windows interactive rendering remains for owner verification.
