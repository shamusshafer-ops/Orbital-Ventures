# G7f — live three-dimensional rendezvous and velocity matching

**2 January 2027 · optional native flight study; Windows x64 owner build.**

## Try it

1. Extract the full Windows ZIP to a new folder. Launch OrbitalFlight.exe,
   select **3D flight lab**, stock hull, frozen career wind, automatic
   staging, and all engines. Ignite (E) and use 40x ascent warp.
2. When the upper stage reaches its actual G7c orbit, select **Maneuver lab**
   then **Rendezvous lab** in the top bar. The complete live spacecraft
   instance transfers, including inertial state, attitude, fuel, time,
   event history and mass ledger. No chaser reset.
3. The default **Inclined satellite** is a passive training target initially
   25 km ahead on an independently propagated orbit tilted by 0.045 degrees
   relative to the insertion plane. Alternatively choose **Co-orbital
   satellite**. Changing the dropdown generates a new training target at
   the current epoch without changing the chaser. These are explicitly
   training targets, not deployed career assets.
4. Choose an intercept horizon of 1800 s; click **Preview intercept · 2 km
   trailing**. The measured chaser and target remain unchanged while the
   planner solves a finite upper-stage burn to reach a 2 km trailing
   waypoint in the target's future rotating orbital frame.
5. Click **Execute burn**. Watch the actual attitude slew and engine firing.
   The lab pauses at cutoff. Select **Coast to waypoint** to propagate the
   actual chaser to the predicted arrival epoch. The target advances on
   its own orbit. Both position and velocity are calculated, never snapped.
6. At arrival, inspect relative velocity and range. Click **Preview
   velocity match** then **Execute burn**. A new independent solution
   minimizes rotating-frame relative velocity at the resulting cutoff.
   Range does not have to remain exactly 2 km because alignment and thrust
   take time. The workflow ends at stand-off, not docking or contact.
7. **Coast +60 s / +600 s** preview clearance before advancing; this is
   free drift, not automated stationkeeping. **Hide forecast** zooms
   the plots to the current separation. Space pauses an active burn,
   X cancels/aborts. **Return to maneuver lab** preserves the complete
   measured chaser state and G7d/e controls. The training target is scoped
   to that rendezvous session; reentering creates a new target.
8. The two maps are orthogonal projections (radial/along-track and
   normal/along-track) of the same 3D target-centred position. Gold
   target, cyan chaser, violet forecast, red 500 m keep-out sphere
   projected into the plane. Markers are symbolic, not vehicle-size
   representations; the velocity arrow is capped for readability.
   Negative range rate is closing, positive opening. Distinguish
   rotating-frame drift from inertial relative speed.

## Physical and numerical model

G7f retains the actual upper-stage SI six-degree-of-freedom solver from
G7d and exact analytic orbit/coast anchor from G7c. A new opt-in command
holds an arbitrary inertial thrust aim; it uses the original bounded RCS
reaction couples to slew the spacecraft, waits until actual attitude
alignment, and integrates the actual nozzle forces and torque at 100 Hz.
Fuel, mass, inertia, ignition cutoff, the 200 km periapsis minimum and
safe-bound-conic checks are unchanged. Normal G7d/e directional burns
still use the ordinary steering code; every standard command clears the
optional inertial aim. The main engine retains full rated thrust, not a
fabricated low-thrust docking mode.

The passive target has an independent double-precision ECI state and
osculating conic, anchored to its own epoch. Selection derives its initial
phase from the measured chaser orbit plus a phase lead, with optional
rotation of the entire target orbit. Chaser maneuvers never alter that
target anchor. Both bodies coast under the same inverse-square central
gravity. Relative position and inertial relative velocity subtract the
two ECI states. For radial/along-track/normal (RTN) velocity, transform
the difference after subtracting the target-frame rotation term
omega cross relative position. The independent central finite-difference
test verifies that this equals the derivative of rotating-frame relative
position. Relative drift zero is not equal to inertial velocity
difference zero when separated in a rotating frame.

The intercept solver uses an impulse-only conic endpoint iteration only
to seed an equivalent delta-v vector. That vector parameterizes a
physical pointing direction and finite main-engine duration using the
rocket equation; no instantaneous velocity change is applied to the real
craft or finite forecast. A bounded damped three-variable shooting
iteration evaluates independent G7Maneuver copies. Each evaluation
performs actual 10 ms alignment and burn steps, then predicts the
ballistic coast to the future trailing point. The separate velocity-match
solver iterates on measured RTN velocity at cutoff. A finite burn must
complete at its commanded duration; the planner rejects a failed or
unsafe shot rather than extrapolating its intended state. It uses one
command at a time, with a 600–3600 s intercept horizon, and a match
window of 0.5–10 km. Velocity matching requires measurable drift and
is not a substitute for translational RCS. Tiny engine pulses are
modeled down to a 10 ms step; restart/ignition transients were not modeled
in G7d and remain absent. A solution is allowed only if the computed
waypoint error is ≤12 m or the matching drift is ≤0.08 m/s.

Forecast path marks are actual integrated relative-position samples
through alignment/burn and analytic coasts. For a coast, inspect every
5 s interval; conservative minimum distance estimate is the closest
point on each relative-position chord minus a curvature allowance
a_max*h^2/8, where a_max bounds both bodies' gravitational accelerations
above the vacuum floor. During finite powered operation, also examine
every 10 ms accepted step, allowing full maximum thrust acceleration
and gravity. Any predicted minimum lower bound below the 500 m training
keep-out rejects automated execution. This is a model-based guard, not
a hardware collision-avoidance certification. Test fixtures include
coincident state and a between-sample chord crossing. No vehicle
contact or docking geometry is modeled in G7f.

The plan's exact chaser state, epoch, ledger and event counts are
captured. A cancelled, stale, blocked or already-executed plan cannot
start. Actual cutoff must exactly match the forecast before the
**Coast to waypoint** command becomes available. The coast uses the
same original G7c method and is independently compared at arrival,
including attitude, angular velocity and fuel. Cancel/abort does not
undo elapsed time, propellant consumption or attitude. No imported or
synthetic chaser state is used for the player-facing scene.

## Measured results

Starting from actual G7c stock/frozen, asymmetric/frozen and stock
engine-out/frozen orbits, all using an 1800 s intercept horizon:

| Case | Alignment (s) | Firing (s) | Waypoint error (m) | Arrival range (m) | RTN speed (m/s) | Main + RCS (kg) |
|---|---:|---:|---:|---:|---:|---:|
| Stock, inclined | 13.08 | 0.51343 | 1.389 | 2001.014 | 12.82745 | 16.903 + 2.952 |
| Same stock, subsequent velocity match | 11.30 | 0.46270 | — | 1967.316 | 0.00137 | 15.233 + 1.581 |
| Asymmetric, co-orbital | 13.40 | 0.50010 | 0.639 | 1999.563 | 12.82979 | 16.464 + 2.251 |
| Engine-out, inclined | 13.00 | 0.46527 | 2.591 | 2001.892 | 12.82583 | 15.318 + 2.844 |

The stock trajectory began with actual 24,999.969 m separation and a
genuine 0.045° orbital plane difference. Relative-frame derivative
error was 2.14e-8 m/s, passive target closed one analytic revolution to
3.79e-9 m within floating-point precision. All four numerical forecasts
matched the actual cutoff and arrival **exactly**, including complete
attitude state and fuel. Lowest computed clearance bound among those
transfers was 1945.837 m, well outside the 500 m guard. Initial transfer
does not implicitly match velocity: it reaches the waypoint with
12.8 m/s rotating-frame relative speed. The match therefore requires a
second real maneuver. Residual stock drift after that burn was 0.00137
m/s, while inertial velocity difference was 2.304 m/s as expected for
two separated objects in a rotating frame. The chaser drifted about
34 m closer to the target during the second maneuver and was not
artificially held at a prescribed radius. No stationkeeping claim.

## Scope and limitations

This tests deterministic consistency within the modeled environment,
not real-world accuracy. The target is a passive training satellite,
not a career-derived or controlled second craft. Central gravity, no
orbital perturbations, no plume interaction, contact, docking,
translational RCS or propagation of an aborted burn through a target
collision; G7d's engineering/RCS/restart assumptions stand. Training
keep-out is conservative and intentionally excludes close approach.
Returning to G7d/e leaves the training target behind and does not
impose its keep-out guard on earlier independent maneuver labs.
G7f does not change G6d career settlement authority, browser jobs,
HTML assets, or Claude's main. The next increment should address
bounded translational RCS and controlled approach/hold toward docking,
while preserving actual measured state and the browser bridge.

Verification: 151 prior numerical and scene records matched exactly,
all 25 prior career results were byte-identical, and the unchanged
browser worker passed all six historical campaign replay permutations
plus a new live three-hull native campaign. The eight G7f numerical
records and the scene check match editor vs headless export. The
Windows export PCK and managed assembly match the tested Linux
headless export byte for byte. Only the Windows x64 owner archive is
distributed. Interactive Windows graphics are still owner verification.
