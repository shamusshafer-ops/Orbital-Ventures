# Orbital Ventures · Parallel Godot flight study

**2 January 2027 — G7i paused; integration I1b:** [I1b report](integration/I1B-REPORT.md) · nameplate, research and tank choices from current v154; two owner-resolved stage references; original I1/v153 still loadable. Existing native flight and bridge unchanged.

**Integration I1 (historical):** [cross-agent handoff](integration/HANDOFF.md) · [shared contract](integration/CONTRACT.md) · [acceptance sequence](integration/MILESTONES.md). Read-only current engineering snapshot and native thermal reference replay, preserving all G7h features and prior bridge.

**G7h physics increment:** [rigid docked flight, aggregate inertia and physical separation](G7H.md). Actual G7g contact states, locked relative transform, combined RCS/coast, equal-and-opposite undock impulse and independent retreat. All previous native and career systems preserved.

**G7g physics increment:** [close approach and physical soft capture](G7G.md). Finite translation RCS, stationkeeping, guarded staged approach, manual translation, abort and contact momentum; retains actual G7f state and all previous native and career systems.

**G7f physics increment:** [live 3D rendezvous and velocity matching](G7F.md). Independent training target, finite intercept and matching burns on actual upper-stage state; all G7d/e and G6d systems preserved.

**G7e physics increment:** [scheduled finite-burn planner](G7E.md). Non-mutating forecasts and actual scheduled execution; all G7d controls and G6d bridge preserved.

**Owner distribution preference (2 January 2027):** Windows x64 only, personal use on one PC. Prioritize physical fidelity and stable performance over download size; other platforms may be used for internal verification only.

**G7d physics increment:** [finite orbital maneuver control](G7D.md). The actual G7c cutoff enters a separate optional maneuver lab; G7a–c and G6d remain available.

**G7c physics increment:** [live 3D orbital insertion and continuous vacuum coast](G7C.md). G7a/b and G6d remain available.

**G7b physics increment:** [3D staging, fairing and debris lab](G7B.md). G7a and G6d remain available.

**G7a physics-only increment:** [3D first-stage flight lab](G7A.md), alongside the unchanged [G6d career bridge](G6D.md).

**1 January 2027 · G5b owner-verified; G6d unified multi-hull weather/propulsion fault bridge implemented; owner desktop/browser review required.** This is the first experiment in the [flight study](https://github.com/shamusshafer-ops/Orbital-Ventures/blob/e96548eedc51c6cdc1d581bc7b11bd7e313aa55a/docs/godot-migration/ROADMAP.md). See [G6d unified career bridge](G6D.md), [G6c weather and propulsion fault](G6C.md), [G6b two-hull bridge](G6B.md), [G6a single-hull bridge](G6.md), [G5b rendezvous and docking](G5B.md), [G5a orbital flight and checklist](G5.md), [G4b powered ascent and checklist](G4B.md), [G4a rocket lab and checklist](G4A.md), [G3 flight range](G3.md) and [G2 playback](G2.md). Stop here for owner review prior to further development.

Claude can continue the HTML roadmap independently. Everything added by this experiment lives under `native/`. The HTML build has no new dependencies. The diagnostic and replay read bundled comparisons and uses its own log directory. The G6a, G6b, G6c and G6d companions run only disposable test careers in memory. It has no ordinary save importer, network integration or production changes.

## Try the original G0–G1 Windows diagnostic

1. Extract the entire Windows x64 ZIP to a fresh directory. Keep the executable, PCK and data folder together. This is an unsigned development build.
2. Run `LunarReference.exe` offline. Look for three rows and **Jolt startup check passed** at the bottom. The Jolt test drops a separate sphere under gravity. The landing figures come from the HTML game.
3. Toggle the terrain with Space or the buttons. L1 tilt should change between 11.7° and 9.6°. Press Esc to exit.

For a headless Windows result, run this in PowerShell from the extracted directory. Expect exit code 0. Logs are under `%APPDATA%\OrbitalVentures-Study-G01\logs`.

```powershell
(Start-Process .\LunarReference.exe -ArgumentList '--headless','--','--smoke-test' -Wait -PassThru).ExitCode
```

**Still open.** Confirm startup, controls and readability on the owner's PC. Record the Windows version, CPU, GPU, driver, RAM and graphics settings. Capture the offline browser baseline before changing flight physics, with the same terrain, view and frame cap planned for G2. Check 1366 × 768 and 1920 × 1080, cold startup and three 90-second trials after warm-up. Record median and p95 frame times, worst hitch, peak RAM and VRAM. Compare 30 and 60 fps caps. A diagnostic screen cannot establish how a rendered descent performs.

## What the browser did

The stock lander used the standard engine, 500 kg fuel, zero throttle, upright at 0.70° N, 23.50° E, 3 m above local ground with 0.5 m/s downward speed relative to the surface. The measured Moon map gives these results at both revisions.

| Case | Gear | Result | Contact | Speed | Final tilt | Slide |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| L1 | Extended | Soft, legs held | 1.48 s | 2.91 m/s | 11.7° | 1.1 m |
| L2 | Retracted | Hard, legs folded | 1.66 s | 3.20 m/s | 16.0° | 0.1 m |
| L3 | Jammed halfway | Hard, legs unlocked and gave way | 1.66 s | 3.20 m/s | 15.4° | 0.2 m |

L3 leg breaks first appear at 1.81 s and 1.91 s. Event times are the first completed calls showing the change. Each trace records the initial state and every subsequent call, with 0.02 s approach calls, 0.05 s contact calls, actual elapsed durations and a 0.005 s contact substep. The patch is 49 × 49 height samples 0.30 m apart centered on the contact frame, with east along columns and north along rows. Each trace includes the craft, epoch, surface velocity, input, event list and outcome.

The original joint harness also runs without the map. On that fallback surface the grades stay the same, but L1 touches at 1.52 s and tilts 9.6°. Keep terrain modes separate in later comparisons.

## Evidence

| HTML source | Build bytes | Records |
| --- | ---: | --- |
| [Planning reference](https://github.com/shamusshafer-ops/Orbital-Ventures/tree/b26d556cf59dd2d3e204f05d347694237e411afd) | 176,887,051 | [b26d556](evidence/b26d556/) |
| [Main at kickoff](https://github.com/shamusshafer-ops/Orbital-Ventures/tree/18016c8d0e6d2724a927f78b3f1f420989c7c5b9) | 176,915,707 | [18016c8](evidence/18016c8/) |

Both use save format 141. Recording schema 1 is private to this test. The manifest pins the source revision and SHA-256 of the generated HTML, Moon map, scenario and uncompressed traces. The two generated games remain in separate build directories outside the patch.

- Node 24.24.0 on Linux x64 built and syntax-checked both games. All 12 pairs of clean-process runs matched byte for byte (24 drops). Between revisions only the initial shape metadata changed. The newer source added boulders and footprints. No boulders occurred in this patch, so rock collisions remain untested.
- Firefox 153.0 opened both offline builds in fresh headless contexts at 1366 × 768. All six mapped runs agreed with Node on event sequence, times, grades, speed, tilt and slide. No startup errors or campaign saves were observed.
- Godot 4.8 stable .NET (6b1d9928d), matching 4.8 .NET export templates, .NET SDK 10.0.405, GL Compatibility and Jolt. C# compiled cleanly. Both x64 release exports built. The Linux release passed headless, including a run loading the Windows PCK. The exported Range.dll files matched byte for byte. The Windows archive passed the PE architecture, bundled data, runtime file and ZIP integrity checks. The Windows executable and graphical display still need testing.
- On a disposable copy, changing L1 to hard failed the Node verifier and the native smoke test. Restoring the original data produced `LUNAR_REFERENCE cases=6 Jolt gravity probe=PASS platform=Linux`.

## HTML regression results

Both full runs started together, each with four workers on the same Linux x64 host. The two reports keep the original classifications, command output, suite timings, exceptions and individual reruns. Neither original run was green.

| Source | Initial pass | Known skip | Timeouts at 180 s | Throttle timing, initial → solo |
| --- | ---: | ---: | --- | ---: |
| [b26d556](evidence/b26d556/gate0.json) | 315/318 | 1 | one-builder | 125.8 → 82.0 ms |
| [18016c8](evidence/18016c8/gate0.json) | 315/320 | 1 | deep-hand, one-builder, rise | 86.0 → 81.1 ms |

The four timeouts passed on rerun in separate Node processes with a 450 s allowance. Some long reruns overlapped. Both builder runs passed 94 checks in 196 s and 203 s respectively. Deep-hand passed 70/70 and rise passed 140/140. Both revisions passed joints 106/106, far-flights 653/653, build parity and quarantine checks. Both skipped the unfinished F4 test in `test-progress-unify.js` as expected.

**Remaining failure on both HTML revisions.** `test-throttle.js` passed 36/37. Recomputing a trajectory averaged over 60 ms even with no other suite running. Both source revisions predate the native code. Repeat the timing on the owner's hardware before drawing performance conclusions. No game code, timing thresholds or tests were changed.

## Reproduce

From the experiment root, run `node native/reference/verify.cjs` to check the saved evidence offline. This needs only Node. To recapture, use fresh detached worktrees and unused output paths. The Firefox step requires Python with Playwright and its Firefox binary installed.

```sh
git worktree add --detach ../ov-plan b26d556cf59dd2d3e204f05d347694237e411afd
git worktree add --detach ../ov-start 18016c8d0e6d2724a927f78b3f1f420989c7c5b9
for rev in plan start
do
  (cd "../ov-$rev" && node build.js && node --check build/game.js &&
    node tests/run-gate0-evidence.js --jobs 4 --output "../$rev-gate0.json")
  node native/reference/capture.cjs "../ov-$rev" "../$rev-drops"
  python native/reference/firefox.py "../ov-$rev" "../$rev-drops"
done
node native/reference/compare.cjs ../plan-drops ../start-drops ../comparison.ovdata
```

Inspect the full gate reports separately. The comparison exits nonzero on trace differences outside initial shape data. Review any shape changes before using a new recording. Keep the pinned evidence intact.

For the .NET editor build, use the versions above with the editor executable available as `godot`. Run from the experiment root.

```sh
cd native/godot
dotnet build Range.csproj
godot --headless --editor --import --path .
godot --headless --path . -- --g01 --smoke-test
mkdir -p ../artifacts/windows
godot --headless --path . --export-release "Windows Desktop" "$PWD/../artifacts/windows/LunarReplay.exe"
# Launch the diagnostic in this export with LunarReplay.exe -- --g01
```

### G6a — disposable career bridge
See [G6.md](G6.md). One original browser-engine first-satellite build and exact hull job, two native command programs, preview and once-only settlement, explicit disposable checkpoint recovery. No regular save import and no production changes.

### G6b — two-hull mission lineage
See [G6B.md](G6B.md). Two independently built exact hulls and four measured flight profiles, eight sequential outcomes, historical receipt protection, and one explicitly bounded original steering-model disagreement. G6a protocol and companion preserved.
