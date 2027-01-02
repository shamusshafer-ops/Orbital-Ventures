# G7h — rigid docking, combined spacecraft dynamics, and separation

**2 January 2027 · optional native flight study, Windows x64.** G7h
extends the actual G7g soft-capture result. All older flight labs and
the G6d HTML/native career bridge remain available, unchanged.

## Try it

1. Extract the complete Windows ZIP into a fresh directory. Launch
   OrbitalFlight.exe, select 3D flight lab, stock hull, automatic staging,
   frozen career wind and all engines; ignite and fly to actual orbit.
2. Maneuver lab → Rendezvous lab. Default inclined satellite and 1800 s
   horizon. Preview intercept, execute, coast to waypoint; preview
   velocity match, execute. Open close-approach lab.
3. Approach 100 m, then 20 m. Arm soft capture / dock assist. The actual
   measured soft capture must succeed; the old rejected-contact and abort
   controls remain independent.
4. Select **Open docked operations**, then **Engage hard latch**. Confirm
   the two body poses do not snap. The gold marker shows the combined
   centre of mass in the target-centred RTN viewport. Inspect the full
   inertia tensor (including products of inertia), total mass, and
   measured relative spin.
5. Select **Advance 60 s** or Resume [Space]. The combined assembly is
   actually propagated during the coast, with a single attitude and
   changing orbital position. No separate analytic target trajectory is
   followed while docked.
6. Try Pitch, Roll or Yaw; choose duration (0.25–10 s), positive or
   negative torque. A physically bounded balanced RCS pulse consumes
   the chaser's real propellant, changes the mass properties and rotates
   the entire coupled vehicle. The scene pauses at cutoff. X stops an
   active command. Time warp caps at 5x during a pulse.
7. With the pulse stopped, **Release latch / spring undock**. The scene
   pauses at the release impulse so both velocities can be inspected
   without a pose jump. Resume or Advance 60 s: the spacecraft now
   move independently with their own velocities and spin. Once the
   measured gap is at least 0.5 m, select **Retreat to 20 m**; the chaser
   uses finite translation thrust to establish a port-relative stand-off.
   It then pauses. If resumed, the spacecraft free-coast independently.
8. Start a fresh launch with New launch. This is a dedicated training
   session, not a persistent career save; the existing career workflow
   does not get new simulated assets or new receipts from this lab.

## Physics and assumptions

G7g soft capture first applies a conservative point impulse. G7h starts
from those **post-impact** independent states, including the target's
actual recoil and angular-rate change (not the pre-impact analytic
target). User-commanded hard latch constrains the observed relative
transform: no position or attitude correction. Inelastic lock equalizes
the two spin rates by conserving aggregate linear and angular momentum
about the combined centre of mass. Relative motion energy dissipates.
Measured residual physical port offset is retained, representing the
captured training ring. Soft capture is paused pending the latch; no
multi-step flexible capture-ring simulation is implied.

The target is the same assumed 18,000 kg cylindrical training vehicle
from G7g, with idealized principal inertia and a matching visual model.
Combined mass is actual upper-stage mass plus target mass. The
six-component symmetric inertia tensor rotates the target principal
tensor into the chaser mounting frame and uses the parallel-axis theorem
for both component centres. Chaser mass, CG and inertia are evaluated
from the original vehicle package and remaining propellant.

Combined rigid state stores ECI COM position and velocity, quaternion
orientation, inertial spin angular momentum and remaining propellant.
A 20 Hz fourth-order Runge–Kutta integrator integrates both component
central gravitational forces and their torque about the common COM.
Member pose, velocity and angular rates are derived from the locked
transform and rigid point kinematics. Component masses are represented
as gravitational point masses; no higher-order individual gravity field
or flexible structures.

The optional balanced attitude RCS pulses use the existing assumed 250 N
jet pairs, actual effective chaser arms and 220 s Isp. No main engine
burns while latched. Torque is rotated from the body frame and drives
the actual combined inertia. Fuel withdrawal uses split co-moving mass
updates; changing mass/CG/inertia shifts the dynamic COM reference while
keeping the mounting geometry and angular velocity continuous. Exhaust
mass is not independently tracked; no slosh model. The chaser engine
ledger stays reconciled with actual pulse/retreat fuel. Main engine
and career bridge are unchanged.

Undocking releases the rigid constraint without changing poses. A
training release spring supplies an impulse at the same actual common
latch point, in the target's outward port-normal direction. Effective
mass includes both rotational inertias and lever arms. Target opening
point speed is 0.18 m/s by design: the impulse is computed rather than
a pair of assigned velocities. The resulting linear and angular momentum
of the two bodies closes; spring work is positive. Both vehicles are
then integrated independently, including torque-free spin of each
non-spherical body. Chaser retreat applies finite three-axis body thrust,
using measured rotating target-relative separation and velocity, with
bounded control and the same chaser propellant ledger. The target
remains passive and keeps its real post-release pose/orbit.

Limits: no hard-latch structural flexibility, port damage, persistent
collision response after release, fluid transfer, multi-port stack,
J2, nonspherical astrodynamics or career save changes. Core clearance,
orbit/range and contact-plane guards stop the study if violated. No
unmodeled bounce, port teleport or automatic re-dock on recontact.
This stage retains both independent bodies throughout the live lab
only; it does not yet serialize them into a career or hand the
post-release target attitude back to the earlier G7f rendezvous scene.

Windows unsigned development package; desktop graphics and control feel
require owner verification. Linux is used internally for numerical and
scene tests; Windows only is distributed.

## Verification
See G7H-CHECKS.json and G7H-TEST-REPORT.md in the package. To reproduce on
Windows from the full extracted folder:
```powershell
(Start-Process .\OrbitalFlight.exe -ArgumentList '--headless','--','--g7h-check' -Wait -PassThru).ExitCode
(Start-Process .\OrbitalFlight.exe -ArgumentList '--headless','--','--g7h-ui-check' -Wait -PassThru).ExitCode
```
