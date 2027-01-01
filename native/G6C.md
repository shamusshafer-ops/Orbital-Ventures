# G6c — frozen launch weather and propulsion fault

**1 January 2027 · Parallel Godot flight study.** Adds a separate V3 disposable single-hull lab; G6a and G6b remain intact. No production HTML, save formats, existing assets, main branch or Claude workflow are changed.

## What is new

The original browser engine (pinned at 01c229da6d460ff7797189dfcfc7f46462d09f23, save schema 142) builds the original 130,967.636 kg first-satellite hull and performs its real launch transaction. Three test scenarios use the same ready hull, different **documented fixed original RNG seeds**, and the original range/reliability decision functions. No development force-outcome menu, injected browser failure, or post-dispatch reroll is used. The V3 job binds the exact hull/order, request UUID, transaction, hardware package, ready and pending snapshot digests, frozen original day and fault readings. Both the resolved scalar vehicle and full browser body are compared with the existing native reference. Godot has one locked program, not a choice of nominal vs intentional cutoff.

| Original scenario | Launch seed | Original range call | Jet magnitude | Original reliability draw |
|---|---:|---|---:|---|
| Ordinary wind | 602 | go | 30.4 m/s | Success |
| Strong wind | 603 | wind | 69.6 m/s | Success |
| Turbopump failure | 610 | go | 30.4 m/s | Propulsion loss, ascent |

All three have the actual frozen sky seed 574521433, ground breeze 3.7 m/s, jet altitude 9,542.1 m, heading 90 degrees, wind direction 72.9 degrees, gust parameter 1.3 m/s. The two ordinary cases have exactly the same complete wind model. The original browser fault selected pump with T+307.5 s, chamber pressure sag over two seconds, rising vibration whine and runaway pump speed.

Native evaluates the **same analytic two-component seeded vertical wind function**, including all five gust wavelengths, at the actual altitude during integration. The planar ascent model uses only the along-track component of the air velocity; the unused cross-track component is preserved and independently checked. The 14 reference altitudes include off-grid heights around the jet/gust layers and the 60 km cutoff. Both components compare to the original JavaScript within 1e-9 m/s; no 100 m interpolation or new atmospheric random draw. Strong wind is a favorable along-track direction in this specific case; this is not a general demonstration of strong winds being safe.

At the original fault instant Godot splits its fixed 20 ms step, cuts propulsion, records a physical event with time, stage, altitude, speed and mass, and continues unpowered flight. It does not fabricate a catastrophic explosion or simply terminate at that instant. The load envelope determines the eventual stop. The remaining propellant is not burned after the failure. For now a pump fault is represented by irreversible loss of the firing stage's thrust, not continuous turbopump machinery simulation.

## Measured profiles

| Metric | Ordinary wind | Strong wind | Pump fault |
|---|---:|---:|---:|
| Native flight result | Safe orbit | Safe orbit | Physical load limit |
| Time (s) | 479.18 | 478.88 | 570.22 |
| Peak altitude (km) | 200.001 | 200.001 | 189.663 |
| Periapsis (km) | 199.989 | 199.985 | Intersects Earth |
| Apoapsis (km) | 201.742 | 201.218 | 187.272 at terminal |
| Peak Q (kPa) | 70.905 | 67.912 | 70.905 |
| Remaining fuel (kg) | 1,840.310 | 1,850.148 | 7,492.362 |

For the pump fault, the upper stage is firing at 307.5 s and 183.320 km altitude. The actual load limit is encountered at 570.22 s and 59.302 km on descent, after 262.72 s of unpowered flight. Mass at fault and terminal is identical, 9,901.453 kg. The suborbital osculating apoapsis changes with drag and is not the peak altitude.

Browser settlement independently checks the original wind function, result trace, conic, mass/fuel ledger, frozen transaction/profile and identity. Preview occurs in a shadow copy; apply once executes the original accounting and original investigation code. The two nominal cases each settle at $921.002M, 600 reputation, 12 science, one expended hull and mission completion. The failure settles at $894.502M, 492 reputation, zero science, one lost hull, no mission completion, **one open propulsion investigation with original readings**. These balances are seeded lab numbers, not user career values. No unrelated original mission anomaly is delegated; the controlled settlement seed 603 yields none on success. Explicit checkpoint restore/cancellation and duplicate protection are retained.

## Owner test

1. Extract the new development ZIP in a fresh directory. Open Career_Bridge_Lab.html in Firefox.
2. Choose Ordinary wind or Strong wind, prepare a fresh test career, save its pending checkpoint and export the job.
3. Open OrbitalFlight.exe, click Career job, choose the job. The frozen scenario loads automatically; ignite and time warp. Export the result.
4. Return to the HTML, preview, inspect orbital metrics and account differences, apply once and save the completed checkpoint. Reimport the same result: no second reward.
5. Repeat with Turbopump failure. At T+307.5 the engine stops while the vehicle is in the upper stage. It coasts, turns back down, and physically stops at the hull limit. Preview and apply: one loss, no mission reward.
6. Earlier labs remain in Examples/G6a and Examples/G6b and work with the same executable.

## Reproduction

- node native/bridge-v3/build.cjs PINNED_CHECKOUT /tmp/g6c-test.cjs node
- mkdir /tmp/g6c-proof ; node /tmp/g6c-test.cjs /tmp/g6c-proof prepare
- For each CASE ordinary, strong-wind, pump-failure: Godot --headless --path native/godot -- --g6-run-job /tmp/g6c-proof/CASE.ovjob nominal /tmp/g6c-proof/CASE.ovresult
- node /tmp/g6c-test.cjs /tmp/g6c-proof verify
- node native/bridge-v3/build.cjs PINNED_CHECKOUT /tmp/Career_Bridge_Lab.html html
- node native/bridge-v3/worker-test.cjs /tmp/Career_Bridge_Lab.html /tmp/g6c-proof

See evidence/01c229d/g6c-checks.json for exported-pack and regression evidence. Windows GUI and real Firefox file GUI still need the owner's manual check; headless actual Godot scenes and the exact embedded worker have been exercised.

## Boundary and next step

This is a deterministic controlled fixture, not a general campaign save importer, all-weather 3D flight model, or secure anti-cheat service. Selecting known seeds deliberately exposes the fault before launch for test purposes. The original investigation fields are retained, but no player edits to real career state occur. V3 scopes weather/fault transfer to the fixed stock vehicle; G6b remains the independent multi-hull lab. Next: generalize versioned job adapters to combine exact hull lineage and supported weather/fault types, then move toward actual 3D crosswind/attitude dynamics and carefully scoped live career integration after owner authorization.
