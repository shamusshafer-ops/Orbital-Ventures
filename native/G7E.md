# G7e — scheduled finite-burn planner

**2 January 2027 · optional 3D flight study, Windows x64 owner build.**
The owner confirmed this is a personal-use, single-PC project. Windows is
the only distribution target; asset/download size is secondary to physical
fidelity and stable performance. Linux is used here only for headless QA.

## Try it

1. Extract the entire Windows ZIP into a fresh folder. Run OrbitalFlight.exe,
   choose **3D flight lab**, stock hull, frozen career wind, automatic staging,
   all engines; ignite E and use 40x ascent warp.
2. After actual G7c insertion, click **Maneuver lab**, then **Maneuver planner**
   in the right-hand panel. Manual flight remains the default and preserves
   all G7d controls.
3. Choose **After delay**, 60 seconds, **Prograde**, 2.0 seconds. Click
   **Preview trajectory**. The live time and fuel remain unchanged. Cyan is
   the measured orbit; purple is the predicted cutoff conic projected into
   the current orbit plane. The primary ring marks scheduled alignment
   start, amber marks predicted ignition, the smaller ring marks cutoff.
   The active segment and marker positions use the actual forecast trajectory.
   Small maneuvers may have overlapping markers at full-planet scale.
4. Click **Coast & execute**. This immediately propagates the live coast
   to the selected start epoch, then runs the actual finite attitude slew
   and burn at normal maneuver warp. It pauses at cutoff and shows measured
   minus predicted position and fuel errors. O toggles map/craft, Space pauses
   the physical burn, X aborts. Cancel before execution costs nothing; abort
   after execution preserves the actual elapsed time, attitude and fuel.
5. Plan another maneuver at **apoapsis**, **periapsis**, **ascending node** or
   **descending node**. Lead is the number of seconds before that event to
   begin attitude alignment. Zero starts alignment at the event, NOT engine
   ignition. The predicted ignition and event epochs are displayed separately.
   If the lead would already be in the past, use the following revolution.
   A lead of a full period or longer is rejected.
6. On a fresh orbit, try **After delay**, 0 s, **Retrograde**, 10 s. The red
   preview shows the predicted limited cutoff and the reason; execution is
   unavailable. The real vessel and its fuel do not change. Revise the
   duration, preview again, or use manual G7d flight with its existing live
   safety interlock.

## Implementation

One scheduled timed maneuver at a time, all eight G7d directions, duration
0.1–120 seconds; coast horizon 48 hours. The plan is tied to the actual
vehicle instance, full ECI state (position, velocity, attitude, angular
velocity, fuel), clock, event count, restart count and propellant ledgers.
A stale or cancelled plan cannot run. Editing inputs, returning to manual
flight, or resuming free coast discards the displayed plan. A completed
plan cannot be executed twice. An input change during powered operation is
disabled.

The forecast is not an impulsive delta-v calculation or an independent
approximation. A new G7Maneuver instance gets the current vehicle and state,
an independent engine and fuel ledger, and an independent G7OrbitCoast with
the original coast anchor and current epoch. It then advances the scheduled
coast and performs the exact same 10 ms midpoint integration and bounded
reaction-couple attitude alignment, actual nozzle thrust/gimbal torque,
propellant consumption and safety cutoffs as G7d. This does not modify the
real craft, its events/engine or its coast state. Prediction samples retain
actual position and time. Execution does not copy predicted cutoff state;
it coasts the live vessel to the scheduled start and calls the pre-existing
G7d command, stepping it on the existing 100 Hz loop. A discrepancy at the
scheduled coast end aborts before starting alignment.

The forecast reports event, alignment, ignition and cutoff times, alignment
and firing duration, delivered scalar thrust delta-v, propellant used in
main and RCS, remaining propellant and predicted osculating elements.
The model blocks plans which would not finish the requested burn, including
fuel exhaustion, alignment timeout, and the existing bound-orbit/200 km
periapsis guard. A blocked forecast can show a safe *partial* cutoff conic;
that partial maneuver is never automatically executed.

## Numerical verification

Five preview/execution cases from actual integrated G7c orbits:

| Plan | Coast s | Align s | Main s | Cutoff Pe × Ap, km | Main + RCS kg |
|---|---:|---:|---:|---|---:|
| Stock frozen, delay 60 s, prograde | 60.00 | 14.40 | 2.00 | 250.434 × 443.037 | 65.844 + 2.350 |
| Same vessel, tangent before apoapsis | 2706.03 | 17.79 | 1.00 | 348.093 × 443.042 | 32.922 + 4.857 |
| Same vessel, normal before AN | 953.56 | 14.49 | 0.50 | 347.905 × 443.065 | 16.461 + 4.403 |
| Asymmetric frozen, prograde at Pe | 4043.79 | 10.79 | 1.00 | 247.509 × 341.089 | 32.922 + 1.534 |
| Stock frozen engine-out ascent, anti-normal before DN | 1077.49 | 13.54 | 0.50 | 247.288 × 253.431 | 16.461 + 2.907 |

In all five cases the separate forecast and real execution produced
**exactly identical double-precision state and clock**, including angular
state, measured propellant and position/velocity. The 10 s retrograde
forecast hit the safety cutoff at 0.53 s firing (200.516 km periapsis), and
execution was blocked without changing the real orbit or fuel. An internal
0.25 kg fixture predicted exhaustion and rejected execution while preserving
the live 0.25 kg. Repeated forecasts, stale plans, cancellation, abort,
undefined apsis/node and invalid input checks passed.

Alignment lead is explicit, not automatically optimized: for the second
case, 10 s lead with a 17.79 s actual slew gave ignition 7.79 s *after*
apoapsis. The third case, 15 s lead with 14.49 s alignment gave ignition
0.51 s before ascending node. The result reflects finite spacecraft
attitude dynamics instead of assuming a maneuver happens instantly.

## Guardrails and remaining work

This is deterministic consistency within the current model, not evidence
of absolute real-world accuracy. G7d's spherical vacuum gravity, assumed
RCS couples, upper-stage restart assumptions, and 200 km floor remain.
No drag at orbital altitude, J2/third-body perturbations, optimized burn
centering, multiple queued burns, manual throttle profiles, escape or
re-entry are introduced. The display is an orbit-plane projection, not a
full 3D trajectory viewer. G7e also does not change G6d career settlement
authority or existing jobs/receipts, HTML assets, or Claude's main branch.
All 141 prior numerical/scene regression records match exactly, all 25 prior
career result files are byte-identical, and the same browser worker passed
all six campaign replay orders plus a fresh three-hull live native campaign.
See the packaged checks for the exact regression and browser job evidence.
Windows GUI requires owner confirmation; the Linux headless test export
and Windows package are compared for matching PCK and managed DLL.
