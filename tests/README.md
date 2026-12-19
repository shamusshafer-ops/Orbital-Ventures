# Headless test suite

The game now lives in `src/*.js` (nine plain classic-script modules loaded in
order into one shared global scope) plus `src/shell.html` (the page template).
`node build.js` (from the repo root) concatenates the modules into three
outputs: the release `orbital-ventures.html` (one inline `<script>`), the dev
`index.html` (one `<script src="src/X.js">` per module), and `build/game.js`
(the bare concatenated script body used by these tests). **`orbital-ventures.html`
is a generated build artifact — edit `src/`, not the HTML.**

These tests run that script body under plain Node — no browser — by stubbing
the DOM, canvas 2D context, Web Audio API, and localStorage well enough for the
game to boot, play, and render exactly as it does in a real browser.

`node build.js --check` is the read-only parity gate: it regenerates all three
outputs in memory and reports every stale or missing artifact without writing
files.

## Running a suite

**Full sweep:** `node build.js && node tests/run-gate0-evidence.js --output /tmp/sweep.json`
(omit `--output` only when you mean to refresh the tracked `docs/evidence/` file). A suite whose
FIRST line is `// @ov-test-mode standalone` runs directly with node (it reads repo files via
`__dirname`/cwd); every other suite is bundled after `harness.js` + `build/game.js`. Add that
directive to any new suite that reads source files instead of running the game. The runner also
fails a suite that prints a partial count (`19/22 checks passed`, `3 passed, 1 failed`) even if
it exits 0.

Run the parity check first; rebuild only when it reports drift. Then concatenate
`build/game.js` **after** `harness.js` and **before**
the test file, and run the whole thing as one script (not `require()`d — the
game declares state with top-level `let`/`const`, which only true script-scope
concatenation exposes to the appended test code):

```bash
node build.js --check                                # read-only: ensure all generated outputs are current
node build.js                                        # regenerate outputs only when parity check reports drift
node tests/test-build-parity.js                       # isolated clean/stale/missing parity coverage
cat harness.js ../build/game.js test-regression.js > bundle.js
node bundle.js
```

`build/game.js` is byte-identical to the release inline script, so
`awk '/^<script>$/{f=1;next} /^<\/script>$/{f=0} f' ../orbital-ventures.html`
equals it exactly — a build-parity cross-check worth running if a `build.js`
emission bug is ever suspected.

Every suite ends with `console.log('N/M checks passed')` and a matching
process exit code (0 = all passed).

Gate 1 has a fast required contract lane covering its five new suites:

```bash
node tests/run-gate1-contracts.js
```

This lane validates the truth/premise registry, canonical state and lifecycle
records, deterministic quote authority and locked First Flight numbers, action
descriptors/accessibility, and the positive G0-B06/G0-B07 promotions. It does
not replace the full `run-gate0-evidence.js` sweep or real-browser validation.

Gate 2 has its own fast required lane:

```bash
node tests/run-gate2-contracts.js
```

It covers stable request identity, exact launch/hull ownership, all six resumable
decision types, decision-aware Skip, v61 orphan rejection, exactly-once outcome
settlement, terminal deferral, and capability-truthful recovery disposition.

Gate 3 has a fast required lane as well:

```bash
node tests/run-gate3-contracts.js
```

It covers the promoted opening-economy path, strict v63 continuity records,
Standard insolvency behavior plus the persisted future-Ironman suppression seam, fresh-cycle penalties and one-time
debt relief, narrow-clock suspension and deferred arrivals, exact sponsored
order/hull ownership, restricted escrow, success/failure/retry settlement,
save/reload, replay safety, and bounded 90-day operating support accrued daily.

## Suites

| File | Covers |
|---|---|
| `test-mission-mass-accounting.js` | Shared launch/mission carried mass, retained power hardware, phase-ordered boil-off, separation, depot top-off, orbital assembly, and planning purity. See `docs/MISSION-MASS-ACCOUNTING.md` for timing assumptions. |
| `test-livery-esc.js` | H1 stored-XSS regression: esc() fundamentals, hostile livery.name renders inert at the vehicle pop-out title sink, import path re-clamps user-string lengths. |
| `test-parts-bridge.js` | E3.0 make-or-break: part graph → stage-IR bridge reduces to the same stages the slider bench produces; Δv/TWR/liftoff/per-stage numerical equivalence + graph integrity + malformed-build handling. |
| `test-parts-render.js` | E3.1 read-only bench renderer: every part shape draws without throwing, stage-Δv/TWR overlay matches real physics (no drift from the E3.0-proven bridge), stage-label count is correct, malformed builds handled, geometry sanity, symmetry tolerance. |
| `test-parts-attach.js` | E3.2 model layer: open-node discovery, node compatibility (class+facing), attach/detach-takes-subtree, snap-target finding, soft warnings. |
| `test-parts-ui.js` | E3.2 interaction logic: palette rendering, click-attach auto-targeting + explicit select, drop→snap→attach path, interactive-render nodePos/markers. |
| `test-parts-staging.js` | E3.3 booster/symmetry: booster part folds into the state.boosters side-channel (not a fake IR stage), off-stage-0 placements warn honestly, symmetry clamped + radial-only, equivalence vs the direct slider-booster path, global state.boosters always restored (success + error paths). |
| `test-parts-physics.js` | E3.4 per-part depth: aero drag loss on part-built vehicles (nosecone relief), drag never leaks into raw stackPerformance (equivalence-critical isolation), power-balance deficit detection, no-avionics reliability penalty, bounded + pure. |
| `test-parts-migration.js` | E3.5 save-safe migration: state.stages→state.build derivation round-trips through the proven bridge, purely additive (stages never mutated), never throws (bad input→null), boosters carry, idempotent, and physics-parity (derived graph flies the same Δv as its slider source — the check that caught the booster prop-override bug). |
| `test-parts-polish.js` | E3.6 bench polish: undo/redo history (deep-clone snapshots, capped, redo-clear-on-mutate), part delete+subtree (undoable, root-protected), blueprint toggle, palette tooltips carrying part/engine heritage. |
| `test-ephemeris.js` | E4.1 real Keplerian ephemeris: Kepler solver round-trips, periods from a^1.5, the Earth-Mars synodic period falling out to ~769 game-days, heliocentric position periodicity + peri/aphelion bounds, textbook Hohmann transfer time (~255 game-days) and phase lead (~44°), phase-geometry launch windows (same {abs,quality} shape as before, quality now varying with Mars orbital position across the opposition cycle), determinism (Math.random fully removed from window gen), and every window consumer + non-window mission left intact. |
| `test-three-guard.js` | E4.2 Three.js plumbing: the `threeOK()` availability guard reports false when THREE is absent (headless harness / CDN or WebGL unavailable / async shim not yet deferred at first paint) so callers take the 2D Solar System fallback, true only when a real-shaped THREE (with `Scene`) is present, never throws, mirrors the `phaserOK()` convention, and the game boots + renders with THREE absent (3D is optional, not required). The shim itself lives in shell.html and isn't Node-testable; this covers the guard every call site gates on. |
| `test-flight3d-staging.js` | Flight 3D event ordering/state mapping: real core drops, serial-equivalent booster-first staging, and the actual long-burn 2×20 t A-4 bench default on both multi-stage and single-stage vehicles. |
| `test-flight3d-vehicle-sync.js` | Frozen launch-vehicle authority and topology: stale mesh rejection, immutable spec/snapshot normalization, booster count/signature checks, and a post-ascent craft containing only the surviving upper stack with no strap-ons. |
| `test-plume-visual-language.js` | Pressure-aware exhaust rendering: no concentric cone construction in launch/orbit/transfer paths, propellant-family colour/smoke identity, vacuum expansion, atmospheric shock-cell envelope, stage-to-stage engine handoff, and Canvas/Three.js visual-language parity. |
| `test-vehicle-fin-scaling.js` | Stage-proportional tail fins: small sounding rockets stay bounded by their own radius/height, dimensions scale monotonically with the carrier stage, extreme aspect ratios remain clamped, and Canvas/Three.js consume the same geometry profile. |
| `test-cape-terrain-cleanup.js` | Cape presentation cleanup: the live ascent guide is absent while physical trajectory math remains authoritative, and the Three.js terrain uses a textured green coastal palette with restrained sandy variation and Canvas fallback parity. |
| `test-cape-ascent-continuity.js` | Pad-to-orbit visual continuity: a broad coastal shelf preserves terrain coverage, texture density remains physical, low-altitude range framing holds pad and rocket together, and complementary material opacity carries the Cape smoothly into the Earth view. |
| `test-docking-compatibility.js` | Docking D0 interface authority: normalized JSON-safe ports/actors/berths, standard-size-role-service compatibility, adapters, exact rejection reasons, occupancy checks, and build-frozen rendezvous fitment distinct from structural attachment nodes. |
| `test-docking-reservations.js` | Docking D0 operation ownership: pure/idempotent two-port reservation, conflict rejection, exact release, reservation-uniqueness audits, and generic read-only presentation records. |
| `test-docking-mission-phase.js` | Docking D1 mission integration: LOR/EOR and optional orbital-assembly operations, frozen automation/reliability, named subsystem/phase/debrief output, real-operation anomaly gating, and unfitted-hull rejection. |
| `test-station-docking.js` | Docking D2 station targeting: visiting capacity separate from permanent ports, exact mission/berth reservation, explicit capsule/pod and station interfaces, cancellation/live-target conflicts, and surface-base non-docking boundaries. |
| `test-docking-transfer.js` | Docking D2 settlement: crew exchange, provisions transfer, same-mission return, remain-docked berth/hull ownership, replay idempotency, lifecycle audit, and save/load continuity. |
| `test-orbit-assets.js` | Docking D3 persistent ownership: deployment leaves an exact hull in free orbit, station visitors promote without duplication, save/load continuity, and the Fleet Registry, Outliner, and Solar Map consume the same asset collection. |
| `test-vehicle-docking.js` | Docking D3 separate-launch rendezvous: exact target-port reservation, frozen actor/target fitment, reciprocal hard-dock links, failure/retry cleanup, simultaneous reservations, target removal, and lifecycle/save audits. |
| `test-docking-operations.js` | Docking D4 persistent operation lifecycle: two-port stationkeeping, wave-off and soft-capture retry, reserve accounting, hard dock, exact undock, relocation, return, save/reload, replay safety, and reverse arrival order. |
| `test-docking-presentation.js` | Docking D5 real vehicle/facility scene snapshots, telemetry, first/routine playback, save history, and unchanged balance invariants. |
| `test-docking-services.js` | Docking D4 services: exactly-once named crew, defined cargo and propellant transfer; LEO depot refueling; power servicing hooks; station-visitor crew exchange; and persisted receipts/resources. |
| `test-scene-math.js` | E4.3.0 3D scene math (the headless core the Three.js shell sits on): "real angles, schematic radii" — scene angles equal E4.1's real heliocentric angles (Earth→Mars scene separation == real separation, so window geometry is preserved), radii are a documented power-law compression (monotonic, outer system bounded), planets lie in the ecliptic, orbit rings close, moons sit beside their parent, time evolution moves planets + returns Earth after a game-year, and the hand-rolled orbit-camera math (eye distance, elevation clamp) is sound. |
| `test-map3d-shell.js` | E4.3.1 Three.js 3D-map shell (flag MAP3D, ships OFF — browser-pending like BENCH_V2): the pure helpers `hexToNum` (body color → 0xRRGGBB, garbage → white, never NaN) and `planetMeshRadius` (bounded, positive, planets ≥ moons), and — safety-critical — that with THREE absent `startMap3D()` returns false without throwing and creates no scene state, `pauseMap3D()` is a safe no-op, and `renderMap()` still runs the 2D path cleanly. The Three.js scene itself isn't Node-testable; this locks in that the flag-off game is unaffected. |
| `test-e05-retention.js` | E0.5 slice B: 24-month dashboard retention plus exact quarterly Chronicle decimation, bounded/score-preserving crisis archival, paged Wire/timeline rendering, and snapshot-based RAF/Phaser hidden-tab pause/resume. |
| `test-assembly3d.js` | Shared Three.js Station/Base bench contract: orbital radial and surface-site scene specs derive from the existing ordered module model, camera/signature invariants, one shared context, and guaranteed SVG fallback when Three/WebGL is unavailable. |
| `test-regression.js` | General smoke test: all difficulties boot, every scene tab renders, a long time-skip, a playthrough bot. Run this against *any* change as a baseline. |
| `test-materials.js` | The collapsed raw-materials market — dip-threshold gating, dip pricing, buy/no-op paths, save/load, render, outliner/glyph surfacing. |
| `test-station-operations.js` | Station operations — resupply contracts, crew assignment/rotation, maintenance condition, repair, and science output. |
| `test-contract-popout.js` | Contracts pop-out overlay and collapsible passive-contract categories. |
| `test-dept-a.js` | Org departments — structure + promotable leads, derived membership, balance-neutrality with no leads declared. |
| `test-dept-b.js` | Career progression — staff XP accrual, effective skill above hire-day base, department training investment. |
| `test-dept-c.js` | Succession + workforce planning — auto-succession on lead departure, unstaffed-department risk, era-scaled reliability penalty. |
| `test-pad-a.js` | Flight pop-out overlay, Slice A — the in-overlay pad phase (countdown/ignition ramp), the pad→ascent seam being frame-continuous, the retired two-container iso-liftoff. First suite to drive `animEnabled=true` rendering rather than the headless fast path. |
| `test-depart-b.js` | Flight pop-out overlay, Slice B — the deferred-departure "cruise begins / ETA" outro card (`spec.mode:'depart'`), driving the real `playMission`/`animLoop`/`endAnim` + `proceedLaunch` dispatch; the actual mission outcome still resolves on arrival, turns later. |
| `test-progress-unify.js` | F4 — the unified "what's happening now" surface (`#ccProgress` as a view of `outlinerItems()`, the retired UPCOMING chips / "Active R&D" stat line). **Work-in-progress: currently 16/34 — 18 checks fail on unfinished F4 behavior, a pre-existing state, not part of the 236-assertion baseline.** |

## Determinism: `seedRNG(seed)` / `restoreRNG()`

Campaign decisions use `campaignRandom()` with a saved cursor. Visual effects
and audio use `Math.random()`. The harness can seed both independently with
`seedRNG()`. For save and resume tests set `state.randomState` directly to
exercise the shipped generator and persistence.

Instant playback still asks for every call left open by policy. Suites that
need automatic answers can call `const restore = installHeadlessAnswers()`
and then `restore()` when done. The harness waits out weather, presses on,
banks reserves, chooses the planned orbit, takes the first anomaly option
and attempts a rescue when affordable. It also picks the first annual
objectives, declines mandates and leaves crises unfunded. The autoplay bot
has its own strategy. Use `BOT_PLAYBACK=animated` to compare with instant play.

Use it around any test that advances real game time through random econ/
logistics/event rolls — `advance()` loops, multi-month e2e flows — where an
unseeded RNG makes pass/fail depend on which random draws happened to land.
`test-station-slice2.js`'s Mars e2e block is the motivating case (flagged
flaky in the 2026-07-17 session log; fixed 2026-07-18 by seeding it):

```js
seedRNG(1);              // fixed seed → same draws every run
for (let i = 0; i < 8; i++) advance(1);
pumpFlightArrivals();
restoreRNG();             // back to native Math.random for anything after
```

`seedRNG()` with no argument defaults to seed `1` (still reproducible, never
silently falls back to real randomness). This does not fix bugs that only
*surface* under specific random draws (e.g. the logged `dockModuleNow`-vs-
decommissioned-facility case) — it just makes which draws happen reproducible,
so such a bug either always reproduces at a given seed or never does, instead
of intermittently.

## Adding a new suite

Copy the `check()`/`pass`/`fail` pattern from any existing suite. If your
feature touches the animated flight overlay (`animEnabled=true`), see
`test-pad-a.js`'s `pumpFlight()` helper — it drives the real `animLoop`/
`endAnim` on a controlled virtual clock rather than reimplementing the phase
math, which is the more trustworthy way to validate render-path changes.

Always re-run the full suite set (a simple shell loop over all `test-*.js`
files) before pushing — each suite validates a different system, and a
change to shared code (state shape, a widely-called helper) can regress one
suite while you're focused on another.
