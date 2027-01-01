# Keeping the browser game safe

[Study overview](README.md) · [Reference build](BASELINE.md) · [Decisions](DECISIONS.md)

## Collaboration

**Suggested working arrangement.** Keep Claude’s checkout on `main`. Use a second checkout or Git worktree for a proposed `experiment/godot-flight` branch. Keep the Godot project under `native/godot/`, its engine-independent C# calculations under `native/core/`, and capture tools, schemas and test cases under `native/reference/`. These paths are proposals. New work stays there through G5. The browser build never needs Godot, .NET or a running local service.

Create the implementation branch only when work begins. Check for existing worktrees and branch names first. If already occupied, inspect the existing work and choose a fresh location. Never reset, stash, clean or switch someone else's checkout. Preserve uncommitted files, local test pages and open pull requests.

**Synchronize at each milestone.** Record the exact browser commit, save version, tool versions and asset revision. Compare changes since the last reference, rerun affected captures and explain any changed outcome. Keep old cases for regression tests. Recheck the latest main before declaring a milestone complete. If a new browser feature is unsupported, open it in HTML and mark the gap. Avoid maintaining two independent copies of every gameplay rule.

## Protect the existing workflow

| Change in the browser game | How the experiment should respond |
|---|---|
| New part, attachment or material | Keep its existing identifier, physical definition and art source. Update the native adapter and add an import case. |
| Revised terrain, leg motion or steering | Capture the changed behavior at its own commit. Keep earlier traces and explain differences. |
| New save layout or field | Read the current [version history](../../docs/SAVE-VERSIONS.md) and [save implementation](../../src/save.js). Check support before import. |
| New mission or gameplay rule | Continue to support it in the browser. Mark it outside the native scope until a corresponding test exists. |
| Updated Blender scripts or kits | Preserve the browser generation route. Add GLB export alongside it. Compare transforms and physical dimensions. |

Preserve the production build, generated kits, existing tests and browser fallback. An experiment that needs a production change should describe it in a separate review with browser regression evidence. Keep private campaigns, local settings and machine-specific paths outside version control.

## Capture and exchange format
**One set of comparison cases.** A reference case is a saved starting state, the exact inputs to apply and the outcome recorded in the browser. Keep these files independent of the full campaign save.

| Record | Minimum information |
|---|---|
| Reference manifest | Case ID, source commit, save version, independent exchange version, asset revision, selected solver, tool versions and resolved random choices. |
| Vehicle | Stable part and instance IDs, assembly links, masses, tanks, stages, control limits and supported commands. Preserve original units and convert once at the boundary. |
| Starting conditions | Body, reference frame, epoch, position, velocity, orientation, angular rate, fuel, terrain samples, local gravity and environment. |
| Commands and results | Simulation timestamps, integration steps, input changes, event sequence, sampled states, final grade and reason. No UI frame times as physics inputs. |
| Career handoff | Pending transaction ID, input fingerprint, save revision, already-applied effects, final resources and event history. Reject unknown versions. |

**Version policy.** Version 141 identifies the reviewed browser build. Treat later browser saves as separate until their capture adapter is checked. Never overwrite browser storage from Godot. Supporting every historical save or converting every active in-flight career would be additional work. Keep originals playable with the matched HTML release.

## Recovery

Before G6, the experiment uses generated fixtures and independent native storage. At G6 use a disposable copy and save a preflight checkpoint. HTML owns the campaign ledger and all final effects. Use the [G6 procedure](ROADMAP.md) to reject incorrect or repeated imports. If recovery fails, retain the evidence, discard the copy and resume the original HTML career.

For any future integration, compare the proposed diff with the latest main. Confirm that every production change was explicitly reviewed, the offline browser build opens without native software, and the standard release checks still pass. If the native route fails, the original route must remain available.
