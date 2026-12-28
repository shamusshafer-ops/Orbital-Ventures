# Pass-on

Where the work stands, for whoever opens this next. Rewrite it at the end of a session; do not add a second one. The work list itself is [ROADMAP.md](ROADMAP.md), and the rules for each system are in [CLAUDE.md](CLAUDE.md).

**Last updated: December 28, 2026.**

## Where we are

Everything the owner ticked off is on `main`. Two steps are built, tested and committed, and wait for the owner's word: OV-W4c-3b (the landing on Mars, `fe3b1b5`) and OV-X1 (a launch without a mission). Ticked off:

- **OV-W4c-1:** real trips to Mars
- **OV-W4c-2:** real trips to the Belt, Jupiter, Saturn and Titan, planned from where the planets are
- **OV-W4c-3a:** the burns of a Mars flight by hand (`src/planet-hand.js`)
- **OV-W7:** the face of the Earth (night side, ground up close, clouds)
- **OV-W8:** the rocket you built is the rocket on the pad
- **OV-W9:** pieces that come off for real, the escape tower leaving by itself, staging by hand (G, J, V), a flame under every booster, a calmer flight camera with click to lock
- **OV-W10:** one panel of readings; dropped pieces no longer come back in an explosion

## What we are working on

"Go anywhere", OV-X in the roadmap: craft first, missions second. OV-X2a (any craft in orbit can go to the Moon) is being built now.

- **Waiting to be tried now:** OV-W4c-3b, the landing on Mars in the same world (`src/mars-land.js`). Test page on the owner's computer: `Orbital-Ventures-Mars-Landing-1986.html`. Landing by hand through its air is OV-P4e.
- **Also waiting to be tried:** OV-X1, a launch without a mission (`src/free-flight.js`). Test page: `Orbital-Ventures-Own-Ship-1969.html`.
- **Built, waiting for the owner's word:** OV-W1 (engineering tabs), OV-W5b (fairings), OV-P4b (capsule), OV-P4d-1 and OV-P4d-2 (flying and docking in orbit), and the OV-B items marked "the owner is to try it".
- **After OV-W:** OV-P4d-3, space walks.

## Open question

The owner's rocket exploded when the upper stage lit. Only the picture of the explosion was fixed; why it exploded was not looked into.

## Build and test

- Build: `node build.js`. It writes `orbital-ventures.html`, which is not in the repo; open that file to play.
- All tests: `node tests/run-gate0-evidence.js --jobs 8 --output FILE` (about 3 minutes, needs several GB of memory; use fewer jobs on a small computer).
- Last full run (2026-12-28, with OV-W4c-3b and OV-X1): 290 of 292 suites passed and `test-progress-unify.js` is always skipped. `test-throttle.js` failed because the computer was busy; alone it passes 37 of 37.
- `test-throttle.js` is a stopwatch and can fail only because the computer is busy. Run it alone before believing it.
- The browser test scripts and ready-made test pages are only on the owner's main computer, not in the repo.

## How the owner works

- Commit and push only when the owner says so.
- Desktop only: no phone layouts or checks.
- The owner tries things in a real browser, then ticks them off.
