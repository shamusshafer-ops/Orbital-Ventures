# Pass-on

Where the work stands, for whoever opens this next. Rewrite it at the end of a session; do not add a second one. The work list itself is [ROADMAP.md](ROADMAP.md), and the rules for each system are in [CLAUDE.md](CLAUDE.md).

**Last updated: December 31, 2026.**

## Where we are

Everything the owner ticked off is on `main`. Three steps are built, tested and on `main`, and wait for the owner's word: OV-W4c-3b (the landing on Mars), OV-X1 (a launch without a mission) and OV-X2a (go somewhere). Ticked off:

- **OV-W4c-1:** real trips to Mars
- **OV-W4c-2:** real trips to the Belt, Jupiter, Saturn and Titan, planned from where the planets are
- **OV-W4c-3a:** the burns of a Mars flight by hand (`src/planet-hand.js`)
- **OV-W7:** the face of the Earth (night side, ground up close, clouds)
- **OV-W8:** the rocket you built is the rocket on the pad
- **OV-W9:** pieces that come off for real, the escape tower leaving by itself, staging by hand (G, J, V), a flame under every booster, a calmer flight camera with click to lock
- **OV-W10:** one panel of readings; dropped pieces no longer come back in an explosion

## What we are working on

OV-UI1 (readouts to move, enlarge and choose from, `src/readouts.js`) is done and ticked off by the owner. "White on black" is the standard; there are four other colour sets.

"Go anywhere", OV-X in the roadmap: craft first, missions second. OV-X2a (any craft in orbit can go to the Moon) is built and on `main`. OV-X2b (the planets) is built and on `main`, and waits for the owner. OV-X2c (refuelling in orbit from a tanker, by docking) and OV-P4d-3 (space walks) are ticked off by the owner (2026-12-30). The owner moved the space walks up to go with X2c, on a line first, and free flight as research in three steps. OV-W11a (the old Solar System page's work moved to the world map, `src/world-plan.js`) is built and on `main`, tried by the owner on `Orbital-Ventures-Map-1971.html`. OV-W11b (the old page removed, about 2,900 lines) is built; the owner is to try `Orbital-Ventures-One-Map-1971.html`. X3 (by hand to Ceres, Jupiter and Saturn) is ticked off (2026-12-30). X4a (Mercury, Venus, Uranus, Neptune, Pluto) is ticked off (2026-12-30). X4b and the planner are built.

- **Newest, on `main` since 2026-12-31, for the owner to play:**
  - landing anywhere (OV-X7a, `src/ground.js`, `src/ground-view.js`): a ship of your own carries a lander (hangar, Payload, *Lander*); in orbit round a solid world its panel has *Land the lander*;
  - up again (OV-X7b, `src/rise.js`, `src/rise-view.js`): *A lander for the crew*, or a robot with an upper half; once down, its panel has *Lift off*;
  - real ground on all seventeen worlds (OV-X7e, `src/relief.js`, `src/touch.js`) and the choice of the exact spot (`src/spot.js`);
  - landing goals (OV-X7c, `src/goals.js`);
  - Codex's rocket detail v1 (draft PR #3, left unmerged as its notes ask), with the tip of the escape tower fixed. The owner loves it. Frame rate on a real graphics card was not measured, and Firefox not tried here.
- **On `main` since 2026-12-31 ("looks great"):** OV-X7e step 4, the measured ground of the Moon, Mars and Mercury (`src/maps.js`). Step 4b, Venus, Pluto and Charon, is on `main` too (2026-12-31), for the owner to try (test page `Orbital-Ventures-Real-Ground-1971.html`). Io has no height map there. OV-X7d, heat, cold and pressure, is on `main` too (2026-12-31), for the owner to try (`src/endure.js`, test page `Orbital-Ventures-Venus-1985.html`). OV-X7f, science and records from standing landers, is on `main` too (2026-12-31), for the owner to try (`src/findings.js`, the same test page).
- **Ticked off by the owner (2026-12-31), on `main`:** moving parts (OV-G5, `src/joints.js`) and names with right-click cards (OV-UI2, `src/part-info.js`). Not tried: the right-click on the orbit screen, Firefox. Boulders, ice and liquid (OV-X7g) are scoped under Parked ideas and wait for his decision.
- **New, waiting for the owner to try:** missions on the same system (OV-X5, `src/job-trip.js`). Test page: `Orbital-Ventures-Missions-1971.html`. And goals, first group (OV-X6, `src/goals.js`): test page `Orbital-Ventures-Goals-1971.html`.
- **Also waiting:** the trip planner (OV-X9, `src/planner.js`), slingshots (OV-X8a, `src/ways.js`) and the larger moons (OV-X4b, `src/moonlets.js`). Test page: `Orbital-Ventures-Trip-Planner-1971.html`.
- **Waiting for the owner to look at:** the jet pack on its rack outside the ship: `Orbital-Ventures-New-Suit-1971.html`.
- **Waiting to be tried now:** OV-W4c-3b, the landing on Mars in the same world (`src/mars-land.js`). Test page on the owner's computer: `Orbital-Ventures-Mars-Landing-1986.html`. Landing by hand through its air is OV-P4e.
- **Also waiting to be tried:** OV-X1, a launch without a mission (`src/free-flight.js`). Test page: `Orbital-Ventures-Own-Ship-1969.html`.
- **And:** OV-X2a, go somewhere (`src/own-trip.js`). Test page: `Orbital-Ventures-Readouts-1969.html`. Not in it: a rescue for a stranded crew, and stopping in an orbit of the Earth on the way back.
- **And:** OV-X2b, the planets (`src/own-far.js`). Test page: `Orbital-Ventures-Planets-1971.html`.
- **Built, waiting for the owner's word:** OV-W1 (engineering tabs), OV-W5b (fairings), OV-P4b (capsule), OV-P4d-1 and OV-P4d-2 (flying and docking in orbit), and the OV-B items marked "the owner is to try it".
- **After OV-W:** more to do outside: mend a satellite, a station, or a fault on the way to a planet.

## Build and test

- Build: `node build.js`. It writes `orbital-ventures.html`, which is not in the repo; open that file to play.
- All tests: `node tests/run-gate0-evidence.js --jobs 8 --output FILE` (about 3 minutes, needs several GB of memory; use fewer jobs on a small computer).
- Last full run (2026-12-31, with OV-G5 and OV-UI2): 316 of 318 suites passed; `test-far-flights.js` failed once by chance (see below) and passed when run again; `test-progress-unify.js` is always skipped.
- `test-far-flights.js` fails by chance now and then (titan_landing home on day 3258, not 3250), on `main` as well: something on the way draws a random number. Not looked into yet.
- `test-throttle.js` is a stopwatch and can fail only because the computer is busy. Run it alone before believing it.
- The browser test scripts and ready-made test pages are only on the owner's main computer, not in the repo.

## How the owner works

- Commit and push only when the owner says so.
- Desktop only: no phone layouts or checks.
- The owner tries things in a real browser, then ticks them off.
