# G7c — live 3D orbital insertion and continuous vacuum coast

**2 January 2027 · isolated flight study · G7b owner-verified.**
The G6d career authority and the G7a/G7b sandboxes remain available. This lab
does not write a career result, change a real career, or introduce a new
browser protocol. The 250 km orbital target is an experimental choice,
separate from the older career mission's 200 km target.

## Try it

1. Extract the entire Windows ZIP to a fresh folder, then run
   OrbitalFlight.exe. Select **3D flight lab** on the orbital launch screen.
   G7c is now the default lab; **G7b staging lab** returns to the prior test,
   with G7a reachable from there. The button remains career-locked.
2. Pick First satellite or Asymmetric test, Calm or Frozen career wind
   (or constant 25 m/s crosswind), all engines or engine 1 out. Automatic
   staging is the default. E ignites, Space pauses, 1x–40x ascent warp;
   optionally enable Pause at release. Camera C, track T, orbit map O.
3. Observe the live osculating periapsis/apoapsis, inclination, eccentricity,
   period, inertial speed and radial/tangential speed. Negative periapsis
   means the osculating path intersects Earth. The map is a projection of
   the instantaneous conic, NOT a forecast of the rest of the powered burn.
4. Guidance cuts the upper engine only after both apsides lie in the target
   band, and the energy target has been crossed. At success, the simulation
   pauses automatically and opens the orbital-plane map. Choose +1 orbit
   or 100x/600x/1200x warp and resume. O returns to craft view.
5. Manual staging/attitude controls from G7b remain in this test; manually
   cutting thrust accepts coast only when the same target band is met.
   The guided phase is recommended for reaching orbit. Reset starts
   another independent run. Coast is unpowered (no maneuver burns).
6. Return to career launch and open the unchanged root Career_Bridge_Lab.html
   to use G6d. All earlier examples are still in the archive.

## Physics and guidance

The G7b double-precision launch-local Earth-centred inertial state,
quaternion, full inertia tensor, actual nozzle forces, rotating atmosphere,
two wind components, propellant mass ledger, stage and fairing dynamics,
and ignition interlocks are retained. G7c adds an optional aim-vector
callback to G7FlightModel; the prior guidance path remains exactly the
same when the callback is absent. No transform or drawing coordinate feeds
back into the physics. The first-stage pitch reference comes from the
pinned original mission plan, compensated for actual ground-relative flight
path; this is an attitude command, not an interpolated flight state.

Upper ascent uses current radius, radial/tangential inertial velocities,
actual vehicle mass and engine characteristics to estimate remaining burn
duration and steer for terminal altitude and near-zero radial velocity.
It commands the actual 6-DOF gimbal solver with a vector and limits
aerodynamic incidence relative to the measured air, not just the vertical
plane. The guidance follows the actual instantaneous orbital plane after
the atmospheric phase; it targets altitude and energy, not inclination.
It is deliberately a heuristic feedback controller rather than an optimal
trajectory solver. Target 250 × 250 km ±10 km; periapsis must be at least
200 km (the atmosphere model's hard vacuum floor). Energy alone, altitude
alone, an escape trajectory or Earth-intersecting conic cannot qualify.
Unqualified overshoot, fuel exhaustion or loss terminates the study without
a synthetic success. The cutoff event is checked at the 100 Hz step
boundary; no claim of exact intra-step cutoff timing.

At cutoff, time, inertial position, velocity, attitude quaternion, angular
velocity, and propellant are copied without projection, teleport, synthetic
circularization or state reset. Analytic two-body propagation of the actual
cutoff conic supplies the position and velocity at elapsed time; fuel and
mass stay fixed. A separate RK4 torque-free Euler rigid-body integration
propagates angular velocity and quaternion with bounded angular increments,
normalized quaternion and the retained physical inertia tensor. Inclination
is relative to the actual spin axis in the launch-local ECI frame, not the
rendering Z axis. Time warp changes elapsed coast time without changing
the powered-flight integration step.

## Measured results

| Case | Cutoff time (s) | Periapsis × apoapsis (km) | Fuel remaining (kg) | Inclination |
|---|---:|---:|---:|---:|
| Stock calm | 483.090 | 247.844 × 252.396 | 1711.617 | 28.499° |
| Stock frozen wind | 482.500 | 247.922 × 252.502 | 1730.973 | 28.495° |
| Asymmetric frozen wind | 498.590 | 247.509 × 252.615 | 2044.621 | 28.496° |
| Stock frozen wind, engine out | 511.870 | 246.890 × 253.406 | 1343.211 | 28.494° |
| Stock constant crosswind | 489.780 | 248.202 × 252.730 | 1558.766 | 40.036° |

The constant crosswind case is a deliberate stress test, not a normal range
wind profile. It meets the altitude target but has large inclination
deviation, proving that meeting an orbit size is not the same as meeting
a prescribed plane. The engine-out case uses more propellant and takes
29.37 s longer than the frozen nominal case. Periods are about 89.36 min.
Halving 10 ms to 5 ms on frozen stock changes periapsis by 2.391 m,
apoapsis by 2.368 m and fuel by 0.000232 kg; same reported cutoff time.
Powered-flight mass ledger closure is within 1e-5 kg (actual errors in
the evidence); staging and fairing proof records are preserved.

Four configurations coasted for two complete revolutions. At each
comparison boundary, an independent 0.5 s velocity-Verlet/kick-drift-kick
gravity integrator propagated the same initial inertial state; max
position deviation 9.70 m, velocity deviation 0.01112 m/s. Analytical
closure after two revolutions is below 5e-8 m (a numerical property of
the two-body solution, not real physical accuracy). Orbital energy and
angular momentum relative changes stay below 1e-10; torque-free rotational
energy and inertial angular momentum relative changes below 1e-4.
All tests require unchanged fuel and vacuum-safe radius, exact handoff,
and rejection of early manual cutoff, escape and high suborbital arcs.
See G7C-CHECKS.json or native/evidence/01c229d/g7c-checks.json.

## Compatibility and boundaries

The unchanged browser bridge remains authoritative for career outcomes.
G7c never emits a career receipt and cannot be launched while a career
job is loaded. The new lab is a separate scene with only a small optional
guidance hook in the existing flight solver and navigation changes. The
prior G7a/b solver records and the earlier career result bytes are
regression-tested. Windows PCK and managed DLL match the tested Linux
export byte-for-byte; headless tests passed, but Windows GUI rendering and
Firefox GUI have not been executed here.

Spherical central gravity only, simplified hull aero and no real
atmospheric drag above 200 km. No J2, lunar/solar perturbations, orbital
plane targeting, RCS, finite orbital burns, collision/fragmentation, plume
loads or actual debris reentry qualification. Debris tracking stops at
main-engine cutoff in this lab; the original staging lab can still be used
for its previous independent body studies. The map depicts a true orbital
plane rather than an Earth geographic ground track. Orbit calculations are
not real-world launch certification. Next: extend live 3D coast to actual
finite burns and maneuver targeting, then shadow-compare new results with
the career engine before changing settlement authority.
