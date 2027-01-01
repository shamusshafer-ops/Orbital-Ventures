# Orbital Ventures · Godot flight study

**Parked · Planning approved 31 December 2026 · Implementation awaits the owner's go-ahead**

The existing HTML game stays playable and keeps its normal development schedule. The proposed first experiment uses the same lander, controls and Moon terrain to compare the browser game with a Windows build. No engine change, development freeze or retirement of the HTML version is approved.

## Where to look

| Document | Purpose |
|---|---|
| [Proposed milestones](ROADMAP.md) | G0–G7, playable demonstrations, stop points and the owner playtest |
| [Architecture](ARCHITECTURE.md) | Which systems move, who advances the physics and how the two builds share models |
| [Compatibility](COMPATIBILITY.md) | Safe collaboration, asset and save boundaries, checks before accepting changes |
| [Reference build](BASELINE.md) | Pinned source, test cases, measurement method and evidence to collect |
| [Decision record](DECISIONS.md) | Approved scope, open choices and how to record a future decision |

Continue using the [production roadmap](../../ROADMAP.md) as the single active queue. This study is a design reference. Its G numbers apply only inside this folder. For example, migration G5 and the game's OV-G5 are independent.

## When the owner is ready

The owner can use this instruction to start the first two milestones.

> Begin the Orbital Ventures Godot study, G0 and G1 only. Read docs/godot-migration/README.md and the current project handoff. Use a fresh worktree from the latest main for the experiment. Preserve the existing HTML checkout, saves, assets, work in progress and other branches. Compare today's game with the recorded baseline. Report the startup check, three lunar cases, test results and file changes before G2. Leave all changes isolated for review.

If the documentation is still in a draft pull request, read it there. Start future implementation from the current production revision. Record both revisions so future results can be reproduced.

**First assignment for Codex.** Begin G0 and G1 in an isolated checkout once implementation is authorized. Produce the baseline report, three reproducible lunar cases and a clean Windows startup check. Show a file-change summary, the exact reference commit and test output. List any steps that require the target desktop. Leave production code, existing asset generators, saves and active roadmap untouched.

**Coordination note for Claude.** Continue the existing HTML roadmap. When a change affects the captured spacecraft, control meanings, terrain, physical units, asset pivots or save schema, mention it in the normal handoff. The experiment tracks those differences against its pinned cases. No parallel Godot implementation is expected from the browser developer.

**Every review should answer four questions.** What can the owner play now? What changed relative to the same browser scenario? Which checks passed, failed or remain unmeasured? Is the observed improvement worth the next milestone?
