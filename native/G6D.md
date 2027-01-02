# G6d — unified multi-hull career, weather and engineering fault bridge

**1 January 2027 · isolated Godot study · protocol V4.** G6b exact multi-hull ownership and G6c analytic weather/fault transfer now operate in the same original browser campaign. Earlier V1–V3 labs, Godot modes and files remain intact. This is separate from the production HTML game; no real saves enter the lab.

## Unified workflow

The unchanged pinned original engine (01c229da6d460ff7797189dfcfc7f46462d09f23, save layout 142) manufactures three actual orders. Stock 1 and stock 3 share the same imported physical design, but are **different physical hulls and build orders**. Asymmetric 2 retains the original alternate tank, verniers and recorder. Original build cost, hangar disposition, liftoff, calendar, reliability, finalization, repeat rewards, reputation, science and investigation logic belong to the browser engine.

| Original hull | Order | Design | Controlled test role |
|---|---|---|---|
| OVH-0001 / hull_1 | ord1 | stock first satellite | Healthy rocket in strong wind |
| OVH-0002 / hull_2 | ord2 | asymmetric | Original deterministic steering forecast in ordinary wind |
| OVH-0003 / hull_3 | ord3 | stock first satellite | Timed original propulsion loss |

Choose any remaining hull, dispatch exactly once, save the pending checkpoint, export the job, fly in Godot, import/preview and apply once. Then choose another hull **without resetting the campaign**. All 6 permutations and all 9 hull/flight-slot profiles are covered. The new single fixed program requires the actual frozen conditions; intentional cutoff remains available in the older G6b companion and is not generalized here.

The fixed launch RNG seed varies by hull and slot, chosen offline to exercise strong wind, deterministic steering forecast and an independent random propulsion failure within every permutation. It is not chosen or rerolled at runtime after the original draw. The original range sky uses the real campaign day and flight count; fields in the catalog are checked against each actual original launch transaction. Build seed 602; settlement seed 603 (controlled separate mission-event checks; unexpected anomalies reject).

| Hull | Launch seed at slot 1 | Slot 2 | Slot 3 |
|---|---:|---:|---:|
| Stock strong wind | 603 | 677 | 603 |
| Asymmetric | 602 | 602 | 602 |
| Stock propulsion fault | 610 | 708 | 610 |

The shared catalog, `godot/ascent/career-v4.ovdata`, is read by both browser build and native package. The browser verifies real frozen original range weather and original reliability class, original sky/day source, original fault (or untimed forecast diagnostic), exact scalar vehicle/full body and package. Each V4 job binds the campaign UUID, unique job/request, exact hull/order, transaction slot, full launch sequence prefix, frozen profile, pre-launch and pending snapshot digests. Native validates the same catalog against the package and job; browser reconstructs result conics, checks full fixed trace, mass/fuel ledger and both axes of the original analytic wind at 14 off-grid altitudes (1e-9 m/s tolerance). In native ascent the **along-track component only** acts on the rocket.

The asymmetric browser outcome has the same exact deterministic structural veto as G6b: steer=true, certain="the uneven load", all other subsystem reliabilities 1. The original browser bypasses writing outcome.day for that case. V4 explicitly derives its day from the original transaction's recorded range sky using the original skyDay function, records dayOrigin="range-sky", preserves the untimed original diagnostic as forecastFault, and transfers it separately from a timed independent fault. Godot resolves only this known physical forecast, not arbitrary reliability failures. Successful physical flight does not create a fictitious investigation or carry stale predicted loss fields. This remains a controlled planar disagreement, not proof the real asymmetrical rocket would survive.

For the fault hull, the original engine freezes a different physical failure depending on launch slot: actual pump, valve or injector. The original timed fault is never overridden. Godot splits its 20 ms step at the exact fault time, disables thrust permanently, records the event, and continues the unpowered trajectory until the physical load limit. The original propulsion investigation receives the preserved diagnostic readings; no second ascent outcome is rolled. The different components currently share a hard loss-of-thrust model, not distinct internal machinery simulation.

## Measured results (9 unique physical profiles)

| Hull / slot | Jet (m/s) | Fault onset (s) | End time (s) | Physical result |
|---|---:|---:|---:|---|
| Stock 1 / 1 | 77.9 | — | 478.84 | 199.931 × 200.276 km |
| Stock 1 / 2 | 68.1 | — | 478.88 | 199.959 × 200.466 km |
| Stock 1 / 3 | 72.1 | — | 478.94 | 199.962 × 200.506 km |
| Asymmetric 2 / 1 | 29.3 | — | 494.10 | 199.990 × 201.674 km |
| Asymmetric 2 / 2 | 8.2 | — | 494.28 | 199.989 × 201.526 km |
| Asymmetric 2 / 3 | 17.0 | — | 494.24 | 199.984 × 201.120 km |
| Fault 3 / 1 | 29.3 | Pump 307.5 | 570.22 | Load limit on descent; peak 189.647 km |
| Fault 3 / 2 | 8.2 | Valve 218.4 | 484.88 | Load limit on descent; peak 170.762 km |
| Fault 3 / 3 | 17.0 | Injector 293.5 | 555.78 | Load limit on descent; peak 187.357 km |

The stock weather is not a claim all strong winds are safe: the original day profile and along-track direction differ by slot. At each failure event the upper stage is firing; no propellant is consumed after onset. The actual original transaction determines the balance, reputation and mission reward. For sequence 123, start day 18 at $885.903M, end day 78 at $915.763M, 599 rep, 16 science. For fault-first sequences 312 and 321, the two subsequent successes settle in the same campaign lifecycle; see evidence for precise per-sequence values. All six finish with two expended and one lost hull, three original receipts, two successes, and one open propulsion investigation with original diagnostic readings. Previously settled identical results are no-ops, including while another job is pending; wrong result, forged condition, invalid sequence, bad ledger and cancelled job reject. Preview is isolated in a shadow state; cancelling restores the byte-exact ready snapshot.

## Owner review

1. Extract the complete Windows ZIP to a fresh folder. Open root Career_Bridge_Lab.html in Firefox or Chromium, click New test career.
2. Three cards should display OVH-0001, 0002 and 0003. Pick a hull and dispatch, save checkpoint and export job. Open OrbitalFlight.exe, Career job, choose the file; scenario, vehicle and frozen weather load automatically. Ignite, use warp, export result.
3. Import/preview and apply once; another ready hull remains. In Godot click Next job as needed. Repeat for all three.
4. Recommended fault-first order 312: the pump fault occurs at T+307.5 s and loss at T+570.22 s. Then fly stock strong-wind and asymmetric missions. Compare repeat rewards and one retained investigation.
5. Check duplicate result, checkpoint restore, cancel before applying, and verify no real career data changes.

Examples/G6d includes all six paired campaigns with the fault occurring first, second or third. Examples/G6a, G6b and G6c retain the old HTML labs and sample jobs. Source and evidence are under native/ only.

## Reproduce

Use pinned clean browser checkout. Build the C# project in Godot 4.8 mono/.NET 10.
- node native/bridge-v4/build.cjs PINNED_CHECKOUT /tmp/g6d-test.cjs node
- mkdir /tmp/g6d-proof
- node /tmp/g6d-test.cjs /tmp/g6d-proof discover GODOT_EXECUTABLE ABS_NATIVE_GODOT_PATH /tmp/g6d-reference.json
- Compare /tmp/g6d-reference.json with the committed reference.json (job identities removed). The harness dispatches through the actual original engine, runs physical Godot results, and settles each in its own campaign; no simulated settlement is used to record these references. The catalog remains strict.
- node /tmp/g6d-test.cjs /tmp/g6d-proof verify
- node /tmp/g6d-test.cjs /tmp/g6d-proof scene EXPORTED_LINUX_EXE -
- node native/bridge-v4/build.cjs PINNED_CHECKOUT /tmp/Career_Bridge_Lab.html html
- node native/bridge-v4/worker-test.cjs /tmp/Career_Bridge_Lab.html /tmp/g6d-proof EXPORTED_LINUX_EXE

Evidence: `evidence/01c229d/g6d-checks.json`. Actual Windows graphical and Firefox local-file browser GUI remain for owner verification.

## Boundary / next

Three fixed hulls, fixed programs, nine validated profiles, one original mission, two physical designs. This is not yet a general save importer, arbitrary fault/mission model, true 3D atmosphere, secure anti-cheat system, or live production integration. Fixed seeds make the original outcomes repeatable and expose the test failure. The browser and native file handshake remains offline; a historical checkpoint can intentionally fork a disposable campaign. Next sensible physics gate: 3D translational/aerodynamic/attitude dynamics with independent crosswind response, then broader actual vehicle/mission coverage.
