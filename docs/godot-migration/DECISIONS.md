# Godot study decision record

[Study overview](README.md) · [Proposed milestones](ROADMAP.md) · [Reference build](BASELINE.md)

## 31 December 2026 · Record the proposal

**Approved scope.** Prepare migration documentation for review, including a short reference in the development handoff. Preserve all work on the HTML game, including Claude's current development. This approval covers documentation only.

**Current status.** Parked. The [production roadmap](../../ROADMAP.md) continues to govern active work. There is no scheduled start or commitment to switch engines. Merging these notes would only make the plan discoverable in the production checkout.

**Reason for the study.** The game already calculates detailed flight and landing behavior. Compare the same craft under the same conditions to identify which interactions, visual tools or controls actually improve. The first comparison is lunar contact because the browser already has reproducible cases for deployed, folded and jammed legs.

## Questions left open

| Decision | Evidence for the owner |
|---|---|
| Start G0–G1? | Owner asks to begin. Check the current revision, test setup and availability of the target desktop. |
| Continue after G2? | The same model, ground and touchdown line up in both views. Report capture and conversion effort. |
| Adopt Jolt for any interaction? | Compare the two G3 solvers with identical inputs, repeated outcomes, timing and hands-on control. |
| Link a campaign? | At G5 demonstrate a launch, separation, orbit and docking. Review unsupported craft and expected maintenance. |
| Expand beyond G6? | Review one successful and one failed career round trip, recovery checks, and the experience of using two programs. |

Godot 4 .NET, C#, Jolt, Windows, directory names, milestone order and numerical thresholds are planning choices. The owner may revise them based on evidence. A full native replacement and retirement of HTML would each require a separate decision.

## Future entries

Append the date, decision, evidence links, relevant commits, constraints, owner feedback and next authorized scope. Record a stopped experiment as a valid outcome. Keep the HTML game and usable findings available in every case.
