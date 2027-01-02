# I1b — Claude engineering contract review integration — 2 January 2027

G7i remains paused at G7h. Reviewed main source ff408161fbd5a8a16f6616670725a273dfe15d93,
save v154, I1 predecessor 9c498b1. All changes confined to native/; no main
edits or merge. Existing live flight, G7h numerical fixtures and V4 disposable
career bridge keep their original v142-era vehicle values and companion HTML.

## Accepted review corrections

Applied Claude's export-additions.patch, plus union of both engine grant forms,
catalytic ignition flag, current manifest counts, explicit semantics and two
source-resolved synthetic engineering examples. Nameplate ratings are whole
engines, not per chamber. Research and tank links validated; engine gates
match owner grant effects. Tank mass factor checked as finite ≥1, not as a
duplicated tuned rule. Tank nominal hazard data is not native career risk.
RCS origin/force/torque clarified with synthetic 1 N direction and COM tests;
no physical RCS rating inferred. Bench coefficients not flight area; I2 uses
resolved flightPhysicsSpec/body. Estimate notes surfaced for vacuum SL,
Corporal Isp, Scout solid; OV-F3/F4 still awaited.

## Verified data
| Category | I1 | I1b |
| --- | ---: | ---: |
| Propellants | 10 | 14 |
| Engines | 20 | 36 |
| Bench parts | 26 | 42 |
| External parts | 31 | 31 |
| Research projects | not exported | 119 |
| Tank material / wall / bulkhead options | not exported | 4 / 8 / 2 |
| RCS layouts / nozzles | 5 / 80 | 5 / 80 |
| Resolved engineering examples | none | 2 |

87 original IDs in fuels, engines, bench/exterior parts are retained. Complete
thermal and RCS catalog sections and three thermal reference payloads are
identical across these pins; envelope digests intentionally differ.
Three generated files repeated byte-identically.

## Two actual owner-solver references, not flight jobs

Controlled synthetic first_sat design: two RD-107 whole engines / eight
chambers, one RD-0110 upper stage, 80 + 12 tonnes propellant. Stage 1 nameplate
vacuum total 2000 kN (1000 kN per RD-107; 250 kN illustrative equal share per
chamber). Main's own flightPhysicsSpec(m,v,{}) and tankBuild captured:

| Metric | Basic research & baseline tank | All research & Al-Li/isogrid/common bulkhead |
| --- | ---: | ---: |
| Research IDs | 3 | 119 |
| Source thrust multiplier | 1.090 | 1.140 |
| Source Isp multiplier | 1.000 | 1.100 |
| Stage 1 resolved vacuum thrust | 2,180.00 kN | 2,280.00 kN |
| Stage 1 resolved vacuum Isp | 313.00 s | 344.30 s |
| Stage 1 resolved dry mass | 13,289.09 kg | 9,580.99 kg |
| Source tank structural factor | 1.00000 | 0.68816 |
| Liftoff mass | 107,387.45 kg | 103,123.14 kg |

Reference conditions combine multiple research and structural changes so the
dry-mass difference is NOT a measured isolated tank material effect.
Actual flight still requires I2 vehicle/geometry import, I3 career job.

## Verification
| Check | Result |
| --- | --- |
| Main source suites | 695 / 695 (8 suites) |
| Thermal owner step replay | 4115 steps; 21 removals; 6749 temperatures; max error 0.000e+00 °C here |
| Schema/digest/protocol & rehashed semantic rejection | 3 + 9 rejections; valid source tank tuning accepted |
| Native wrench | Synthetic 1 N opposite exhaust, COM torque/translation invariance |
| Original I1 catalog | Exact v153 triple accepted and 6749 temperature samples replay |
| UI | 14 categories incl. research, tank and resolved examples; headless |
| Previous G0–G7h flight and UI | 187 exact prior log records |
| Prior career | 25 receipt files byte-identical; 6 original campaign permutations plus fresh live three-flight campaign |
| Release | Windows x64 PE; Linux/Windows PCK and Range.dll byte-identical; 10 new check log lines, UI, legacy identical editor/release |
| Windows GUI / browser GUI | Not run here; owner review required |

Do not infer gameplay accuracy or reality from “zero temperature error”: it
is heat-step replay for recorded source inputs, not a native live trajectory.
We have not imported current meshes, made the new values live in flight,
integrated true RCS forces, estimated settling time, migrated career saves,
or written production saves. The original I1 package remains untouched.
