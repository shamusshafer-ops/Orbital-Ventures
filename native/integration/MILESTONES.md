# Integration gates — G7i held at G7h
This is the native integration acceptance sequence, not another browser roadmap.
Each gate is an additive native-only change, tested against the previous gate,
with a new Windows package when appropriate. Keep owner-reviewed builds intact.

| Gate | Objective | Acceptance before proceeding |
| --- | --- | --- |
| I1 | Shared engineering catalog and development handoff | Read-only pinned main export, native validation, independent thermal-step replay, owner source and G7h regression tests; handoff available to Claude |
| I1b | Claude contract review + v154 catalog | Apply reviewed additive fields, validate owner gates/tank choices/nameplate vs resolved values, preserve old v153 and G7h regression; update contract and report to main |
| I2 | Current vehicle and Blender/model asset interoperability | Import representative current rockets, orbital craft and external pieces from actual owner plans, attachment/axis/scale validation, mass ledger and mesh/material fidelity, Windows review; no invented shapes standing in for real import |
| I3 | Save-v154-or-newer disposable career bridge | Pin then-current revision; frozen multi-hull jobs, weather and failures, exactly-once receipts and lifecycle validation; include stage recovery, debris and crew touchdown; test migrated formats on copies only, keep old V4 and do not touch production saves |
| I4 | Thermal, aero and engineering failures in live native flight | Connect part IDs, measured surfaces, heat/shield/dynamic pressure, physical loss, changing mass/inertia and damage receipt; match owner fixtures and document deliberate physical improvements; shield and recovery tests plus Windows flight; tumbling-stage drag/spin benchmark for Claude |
| I5 | Persistent native spacecraft and two-way state contract | Docked/undocked craft, resource/inertia ledger, reference frame and epoch, versioned state round-trips and career consistency; browser remains sole career authority; separately qualified physical settling benchmark for Claude |
| Resume G7i | Next flight-physics increment | Prior gates accepted by owner and limitations explicit. Continue native physics, reuse shared data rather than diverging. |

For each gate: record source pin + save version, generated hashes, changes,
test evidence, limitations, one actionable owner handoff, and regression status.
If main moves while testing, keep current pin; review new changes at next gate.
Never merge main or cherry-pick browser changes into the native branch without
explicit owner direction. Import canonical material through the adapter instead.
