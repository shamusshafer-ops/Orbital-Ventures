# G7d — finite orbital maneuver control

**2 January 2027 · parallel Godot study.** G7d is an optional continuation
of the actual G7c upper-stage orbit, not a replacement for the earlier
flight labs or the G6d browser/native career authority.

## Try it in Windows

1. Extract the entire ZIP to a new folder. Launch OrbitalFlight.exe and
   choose **3D flight lab**. Select stock vehicle, frozen career wind,
   automatic staging and all engines (or engine 1 out). Ignite with E and
   use 40x ascent warp.
2. When the G7c insertion succeeds, the simulation pauses. Select
   **Maneuver lab** in the bottom bar. The vehicle's exact inertial position,
   velocity, orientation, angular velocity, propellant, mass and clock
   enter the new scene. The button is disabled until an orbit is acquired.
3. In the maneuver lab select **Prograde**, duration 2.0 s, Align & burn.
   The actual upper stage slews first with balanced reaction couples; engine
   ignition waits until alignment is acceptable. The 100 Hz finite burn
   stops at the commanded duration or a safety/fuel limit. It pauses at
   cutoff. O toggles craft view and the orbital plane map. The cyan conic
   is current, the dotted conic is the entry orbit projected into the
   current plane. The amber arrow is the selected burn aim, not a velocity
   impulse. The map is not a geographic ground track.
4. For a sequential guided test from a fresh G7c orbit: select Periapsis
   then Raise apoapsis +100 km. When cutoff occurs, select Apoapsis then
   Circularize at apsis. Select Ascending node then Inclination +1°.
   Follow your telemetry and remaining fuel. Select +1 orbit (or set
   100x/600x/1200x coast warp and Space) to coast in the new actual orbit.
5. A short retrograde burn such as 0.2 s lowers periapsis. A longer
   retrograde burn on the initial low orbit will be safety-cut before
   the osculating periapsis falls below 200 km. This is intentional.
   Other timed directions: radial inward/outward, normal/anti-normal,
   tangential/anti-tangential. Abort (X) stops without undoing elapsed
   time, fuel consumed or attitude motion. Space pauses/resumes.
6. Use New launch · G7c to start a new ascent or Career launch to return
   to the older career workflow. G7a/b selectable from G7c as before.
   The G7d sandbox does not export career receipts. The existing root
   Career_Bridge_Lab.html and all prior job/results remain unchanged.

## Physical model

The genuine post-cutoff G7c ECI state is retained. Every accepted active
step evaluates G7FlightModel's real upper-assembly mass and inertia, vacuum
thrust, nozzle positions, gimbal constraints and force/torque. The same
midpoint SI integrator advances position, velocity, quaternion and angular
velocity; fuel flow is committed to the propellant ledger. Engine force
follows physical orientation and gimbal, not the requested direction
as an instantaneous delta-v. The main engine is allowed to restart in
this lab: ignition transient, ullage, restart count and thermal constraints
are not currently represented by the pinned original hardware design.

**Experimental attitude-control provision:** balanced reaction couples
with two 250 N jets per axis; effective pitch/yaw arm derived from
35% of upper-stage length (4.508 m for stock), roll arm the upper-stage
radius (0.994 m). Each torque component is bounded by 2 F l. The propellant
flow is sum of absolute jet force divided by 220 s effective specific
impulse and standard gravity. These are explicitly assumed engineering
parameters, not measured equipment or an added dry-mass part. The
couples' equal/opposite force is net zero. Their use reduces the existing
upper-stage propellant and redistributes mass via the same G7 assembly
model; no separate free RCS fuel exists. The main engine is blocked until
actual nose/aim error is below 0.5° and body angular speed below 0.018 rad/s.
During main propulsion TVC controls pitch/yaw and reaction couples damp
roll. No general translational RCS or hardware certification is implied.

Timed burns are 0.1–120 s in UI; alignment is allotted at most 120 s.
Power integration step is 10 ms, split at burn duration and fuel boundary.
Maneuver targets are measured at completed steps, so small finite-step
overshoot is possible. A candidate step whose osculating conic is unbound
or dips below 200 km is not committed, retaining the last safe integrated
state and corresponding propellant. The guard prevents re-entry/escape
maneuvers in this vacuum-only test. It is not an orbital safety guarantee
in the real world.

Guided assists:
- Raise apoapsis: coast to near periapsis, then tangentially thrust until
  the measured apoapsis has risen by the commanded amount (UI +100 km).
- Circularization: coast to an apsis, then accelerate/decelerate
  tangentially toward actual local circular speed; accepts only small
  residual eccentricity (≤0.0003), rather than projecting onto a circle.
- Inclination ±1°: coast to an equatorial node computed from the actual
  orbit normal and Earth spin axis. Select normal or anti-normal according
  to node and requested sign. Stop on measured inclination target.
  Normal/anti-normal timed burns intentionally do not guarantee a
  prescribed inclination change elsewhere in the orbit.
- Coasting: propagate the actual post-burn bounded vacuum conic
  analytically with unchanged fuel and torque-free RK4 attitude, exactly
  the same method as G7c. The constructor permits any safe bound vacuum
  orbit in the new lab, with G7c's insertion-target validation unchanged.

## Measured results

All timed runs below start independently from the actual G7c stock frozen
weather cutoff: 247.922 × 252.502 km, 28.494941°, 1730.973 kg remaining.

| Command | Align (s) | Main burn (s) | Resulting Pe × Ap (km) | Inclination (°) | Main + RCS used (kg) |
|---|---:|---:|---:|---:|---:|
| Prograde | 2.88 | 2.00 | 249.983 × 443.393 | 28.494931 | 65.844 + 0.037 |
| Retrograde | 17.12 | 0.25 | 226.651 × 250.271 | 28.495043 | 8.231 + 5.710 |
| Normal | 12.99 | 2.00 | 248.420 × 253.283 | 28.371554 | 65.844 + 2.444 |
| Anti-normal | 12.96 | 2.00 | 248.438 × 253.270 | 28.623215 | 65.844 + 2.492 |
| Radial out | 11.92 | 1.00 | 224.672 × 276.460 | 28.494951 | 32.922 + 2.470 |
| Radial in | 14.21 | 1.00 | 229.271 × 271.931 | 28.494925 | 32.922 + 2.466 |

The longer retrograde guard test cut after 0.53 s of actual firing,
at 200.516 km periapsis, rather than allowing an unsafe step. A separate
internal 0.25 kg exhaustion fixture consumed exactly that fuel and refused
further restart. A slew abort retains elapsed time, fuel and attitude.

One spacecraft, sequential guided program from the same cutoff:

| Event | Pe × Ap (km) | Inclination (°) | Propellant remaining (kg) |
|---|---:|---:|---:|
| G7c cutoff | 247.922 × 252.502 | 28.494941 | 1730.973 |
| Raise apoapsis | 247.922 × 352.683 | 28.495072 | 1692.096 |
| Circularize | 352.148 × 353.769 | 28.495187 | 1654.507 |
| Inclination +1° | 352.582 × 354.400 | 29.496187 | 1496.559 |
| Coast one full revolution | unchanged | unchanged | 1496.559 |

Cutoffs for the guided commands occur after 1.05, 1.09 and 4.70 s of actual
firing, respectively (alignment and coast intervals are separate). Small
altitude changes during inclination maneuvers reflect finite thrust over
a moving orbit, not a forced perfectly constant-radius rotation.

The 10 ms vs 5 ms timed prograde check differed by 0.00111 m periapsis,
0.01604 m apoapsis, 0.000052 kg fuel and <0.000001 m/s delivered scalar
delta-v; this measures convergence within this model, not real-world
prediction accuracy. After three guided burns, full-orbit propagation
closed to 1.46e-8 m numerically, preserved both orbital energy/angular
momentum and fuel. The mass/fuel ledger errors were <1e-6 kg in all tests.

## Verification and limitations

Headless Godot physics and scene test passed: actual G7c handoff, timed
burns in six directions, automatic targets, finite attitude, ignition
interlocks, cutoff guard, abort, fuel exhaustion, 10/5 ms convergence,
and post-burn coast. See G7D-CHECKS.json and
native/evidence/01c229d/g7d-checks.json for raw measured records.
The older physics/scene checks and all 25 exact prior career results are
regression-tested; the original browser worker was exercised in all six
orders and a new live three-hull campaign. No production changes; existing
career job remains authoritative, sandbox unlock only after insertion.
The Windows PCK and DLL match the tested Linux export. Windows graphics
and Firefox GUI are owner verification, not claims from these headless
tests.

Spherical central gravity, no J2, perturbations or drag above 200 km;
no re-entry, escape, docking/translation RCS, variable thruster plumbing,
engine hardware restart limits or optimized burns. The new orbit layer
does not yet replace or settle the original career-engine outcomes. Next:
add maneuver planning/preview and timed node execution, then generalize
3D orbit physics toward rendezvous and transfers while shadow-comparing
measured outputs against G6d before any authority change.
