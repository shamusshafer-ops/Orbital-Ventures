# I1 shared engineering integration — 2 January 2027

G7i paused at G7h. Owner engineering source 5c2e93f8a9b011fc922fd9c776999e7e695681e8, save 153.
The old career bridge still targets v142; no production save migration or live solver changed.
Catalog and thermal traces exported twice, byte-identical. No production code or save edited.

| Verification | Result |
| --- | --- |
| Original owner fuel / heat / shield / RCS suites | 111 + 63 + 72 + 106 = 352 / 352 |
| Catalog | 10 propellants; 20 engines; 26 bench and 31 outside parts; 5 materials; 17 thermal pieces; 4 shields; 2 canopies; 5 RCS layouts / 80 nozzles |
| Wet pod | 1382 steps / 7 removals / 2303 temperatures |
| Dry pod | 1478 steps / 7 removals / 2421 temperatures |
| Capsule service | 1255 steps / 7 removals / 2025 temperatures |
| Thermal replay total | 4115 steps; 21 removals, 6749 temperatures, max error 0.000e+00 °C on test host |
| Digest and protocol rejection | PASS (three changes) |
| Inspector | All 9 categories selectable; all 3 replay summaries; headless |
| Previous G0–G7h numerical and UI | 187 prior records, all match |
| Existing bridge | 25 exact prior receipts; 6 campaign permutations + fresh three-flight campaign; companion bytes unchanged |
| Release | Windows x64 PE, identical Linux/Windows PCK and managed DLL; 6 I1 log records + UI match editor/export |
| Windows GUI | Not run here; owner check required |

Heat replay uses the browser integrator's captured heat/pressure input and
owner-created piece state. It checks the native heat step, not a complete
native thermal trajectory, shield ablation, pressure tearing, thermal damage
in live flight or recovery. These three scenarios terminate by breakup.
No native live flight/career operations consume the new catalog yet.
Current model geometry is fingerprinted, not imported. See HANDOFF.md,
CONTRACT.md, MILESTONES.md and I1-CHECKS.json.
