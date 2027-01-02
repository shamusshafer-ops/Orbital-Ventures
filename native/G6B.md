# G6b — two physical hulls in one disposable career

**1 January 2027 · Parallel Godot flight study · continuation of G6a.** Everything remains under native/ on experiment/godot-flight. No changes to main, production HTML, browser engine, user assets or real save files. The G6a lab and protocol remain intact; the new v2 lab is separate.

## What this adds

The original pinned browser engine builds **two distinct orders and two actual hangar hulls**, OVH-0001 and OVH-0002, in the same disposable campaign. The second hull is not a renamed stock rocket: it carries an asymmetric external tank, two verniers and a recorder. Its resolved propellant, dry mass, thrust, area and full body geometry must equal the exact imported native package before dispatch. The selected physical hull, order, design, package SHA, campaign UUID, job UUID, original request and original transaction are all bound to the job. Godot loads the corresponding assembled 3D rocket and its actual flight program.

Select either hull. The original browser launch transaction reserves that exact order, charges its original costs, owns pad/time/liftoff, then holds the copy. Native executes one of two deterministic programs: nominal insertion or intentional cutoff 15 seconds after upper-stage ignition. The browser checks identity, checksum, full measured trace, its own independent conic calculation, fuel and mass conservation. It previews settlement in a clone; only the original finalization logic changes the career. After applying, the remaining hangar hull can dispatch into a second independent transaction, without resetting the career. Each original receipt and hull disposition is audited. Prior identical results are no-ops even during another pending mission, and altered, foreign, cancelled or wrong-hardware jobs are rejected. Cancellation restores the exact pre-launch snapshot; closing a lab requires an explicit checkpoint save.

### Important physical-model disagreement

The pinned HTML model marks the asymmetric design as a **deterministic steering loss**, with its structural subsystem at zero reliability and all other subsystems at 1. Its original outcome is specifically marked steer=true, certain="the uneven load", with an untimed derived fault. The original hand-flight path explicitly recognizes steering predictions as potentially recoverable by a pilot. The existing Godot planar model independently flies that exact package to ~200 km orbit.

For this controlled fixture only, the bridge allows physical authority to resolve this one exact steering veto. Original frozen phases and odds are retained; stale failure fields are removed only when the measured native flight succeeds. It does **not** override independent reliability failures or unsupported weather/anomaly cases. Those stop the transaction handoff. Test cases explicitly reject a non-steering loss or an additional independent subsystem reliability reduction. This is a documented architecture decision, not proof that native is more accurate than browser for every asymmetric design; the current native model is planar and omits full 3D lateral dynamics, real winds and random faults in the career bridge.

## Measured reference profiles

| Metric | Stock nominal | Asymmetric nominal |
|---|---:|---:|
| Launch mass | 130,967.636 kg | 155,162.135 kg |
| Propellant lower stage | 95,000.000 kg | 117,530.026 kg |
| Flight time | 479.42 s | 494.42 s |
| Periapsis | 199.928 km | 199.989 km |
| Apoapsis | 200.269 km | 201.464 km |
| Remaining upper propellant | 1,832.437 kg | 2,181.912 kg |
| Peak Q | 73.985 kPa | 54.021 kPa |
| Maximum proper acceleration | 7.744 g | 7.405 g |

Both cutoff programs physically terminate at a hull-load limit on descent (stock 406.84 s, peak 140.110 km; asymmetric 429.20 s, peak 138.961 km). Neither earns a mission success. Both nominal traces meet the 200 km target envelope.

In the original browser, ready capital is $890.538M with two genuine hangar hulls on day 9. All eight two-flight combinations (both launch orders × both programs for each launch) passed. Example: stock cutoff → asymmetric nominal ends at $914.978M, 592 reputation, 12 science, 2 flights and 1 success, stock lost and asymmetric expended. Both successful flights in stock-first order end at $921.418M, 602 rep, 16 science and 2 successes: the second earns original repeat-mission rewards rather than a second first-mission windfall. Both losses end at $888.478M, 484 rep, no science, and two lost hulls. The second launch shares day 39 because the fixture has the original game's high pad-level cadence.

### Reproduction

Use the pinned browser checkout (01c229da6d460ff7797189dfcfc7f46462d09f23, original save schema 142).
- node native/bridge-v2/export-catalog.cjs /tmp/catalog.json ; cmp /tmp/catalog.json native/bridge-v2/catalog.json
- node native/bridge-v2/build.cjs PINNED_CHECKOUT /tmp/g6b-test.cjs node
- mkdir /tmp/g6b-proof ; node /tmp/g6b-test.cjs /tmp/g6b-proof prepare
- For each design (first_sat, asymmetric) and program (nominal, upper-cutoff), run Godot --headless --path native/godot -- --g6-run-job /tmp/g6b-proof/DESIGN.ovjob PROGRAM /tmp/g6b-proof/DESIGN-PROGRAM.ovresult
- node /tmp/g6b-test.cjs /tmp/g6b-proof sequence-prepare
- For each first design, first program and second program, run Godot --headless --path native/godot -- --g6-ui-check /tmp/g6b-proof/DESIGN-FIRSTPROGRAM-second.ovjob SECONDPROGRAM /tmp/g6b-proof/DESIGN-FIRSTPROGRAM-second-SECONDPROGRAM.ovresult
- node /tmp/g6b-test.cjs /tmp/g6b-proof verify
- node native/bridge-v2/build.cjs PINNED_CHECKOUT /tmp/Career_Bridge_Lab.html html
- node native/bridge-v2/worker-test.cjs /tmp/Career_Bridge_Lab.html /tmp/g6b-proof

Browser build parity and package/body matches verified. Seeds are fixed and documented: build 602, launch 602+17×original flight count, settlement 603. These are fixture-specific, not production randomness, no outcome rerolls. Cancel/retry has a different UUID but same deterministic risk with the same starting state. Save files remain disposable explicit checkpoints; old pending snapshots can branch a separate test history, not a global anti-cheat guarantee. The original campaign lifecycle audit runs on ready, pending, settled and restored states.

### Owner manual test

Extract the full Windows archive. Open Career_Bridge_Lab.html, New test career, select OVH-0001 or OVH-0002, Dispatch selected hull, save checkpoint and export job. Open OrbitalFlight.exe → Career job, select .ovjob and program, Ignite, time warp if desired. Export result, import/preview in HTML, apply once. Dispatch the remaining hull in the same browser copy, save and export; click Next job in Godot and load it. Re-import an old result after the next dispatch or after both settlements; balances and statuses must remain unchanged. Try a cancelled pending job and observe exact recovery. Restore completed checkpoint and check both receipts.

The former G6a companion is supplied separately in Examples/G6a; its v1 jobs and results are unchanged. The v2 lab deliberately rejects v1 checkpoints rather than migrating them silently.

### Scope and next steps

The lab is not a live save importer; only these two frozen first-satellite hulls, these measured programs, calm planar ascent, deterministic fixture risks and controlled settlement are supported. Manual steering, actual wind/fault transfer, unrestricted hardware, further missions, command-log resumption and wider independent validation are future gates. Windows UI and actual Firefox file/worker behavior still require owner review. G7 endpoint choice remains separate. Do not merge.

### Release checks

Linux and Windows PCK and managed DLL agree byte-for-byte. Four measured profiles agree exactly between the editor and both release-hosted loaded scenes; eight second-flight scene results were produced and accepted, and both original G6a v1 result files are byte-identical. Five rehashed native wrong-hardware/identity/risk jobs reject. The original browser-core tests and exact packaged worker pass; all 50 prior numerical records match, plus prior scene/handoff, custom design, G2 replay and G01 gravity checks. Windows exe is PE x64 and has its portable .NET runtime. Actual local Windows GUI (including Next job) and Firefox file-worker interactions were not available to test here. See evidence/01c229d/g6b-checks.json.
