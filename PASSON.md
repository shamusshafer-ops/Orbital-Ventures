# Pass-on

Where the work stands, for whoever opens this next. Rewrite it at the end of a session; do not add a second one. The work list itself is [ROADMAP.md](ROADMAP.md), and the rules for each system are in [CLAUDE.md](CLAUDE.md).

**Last updated: January 2, 2027.**

## Where we are

Everything built so far is on `main`, and the owner has reviewed all of it in game (2026-12-31), up to and including the boulders (OV-X7g step 1, `src/boulders.js`). Nothing waits for his try. The last thing added is a small touch he called awesome: the crew's footprints (`src/footprints.js`).

Not checked by the agents, so look here first if something is odd: the right-click cards on the orbit screen; boulders with a landing by hand, in Firefox, and their frame rate on a real graphics card; Codex's rocket detail v1 (draft PR #3, left unmerged as its notes ask) in Firefox and its frame rate.

## What is next

- **Newest (2027-01-02):** OV-F3, what the small jets burn (`src/rcs-fuel.js`), and the terms of the industry on the flight, orbit, landing, outpost and satellite screens; both on `main`, still to be tried by the owner. Next: F4, solids with true figures.
- **Before it (2027-01-02):** OV-F2, true figures for every engine and sixteen new ones, and OV-F2b, how tanks are built (walls and bulkheads), both opened by research, on `main`, still to be tried by the owner; the landing-legs fault is mended (`backFly`), and a coasting upper stage no longer tumbles. On `main` before it: F1 and the drop-downs (`5c2e93f`).
- **Godot (2027-01-02):** ChatGPT's native flight is on `experiment/godot-flight`, draft PR #5. Our review and the changes it must inherit are in `docs/godot/HANDOFF-FROM-MAIN.md`; keep that file up to date, do not merge the branch. F2 is on `main`, so it can take its next snapshot.
- **Before it (2027-01-01):** OV-G6, flames, smoke and the flame trench (`src/plume.js`), accepted by the owner and on `main`. Not checked: smoke at night, Firefox, drawing speed on a real graphics card.
- **For the owner to try:** OV-F3 and the new terms (`Orbital-Ventures-Thrusters.html`), OV-F2 and F2b (`Orbital-Ventures-Engines.html`), OV-G7 and OV-G8 (`Orbital-Ventures-Stations-and-Jets.html`), OV-X6 second group, OV-E2 to OV-E8 and OV-P4d-4.
- **Open in the roadmap:** re-entry (OV-E, comes before OV-X6, holds the old OV-P4c and OV-P4e), worlds with almost no gravity (OV-P4f, next: P4f-1), real propellants (OV-F, when he says yes), OV-C7.1 and C7.2, and the next chapters of The Quiet One and The Knock.
- **Only the owner can do:** the exit checks OV-R2 and OV-R3, and the play-through of OV-C5.1.

## Build and test

- Build: `node build.js`. It writes `orbital-ventures.html`, which is not in the repo; open that file to play.
- All tests: `node tests/run-gate0-evidence.js --jobs 8 --output FILE` (about 3 minutes, needs several GB of memory; use fewer jobs on a small computer).
- Last full run (2027-01-02, with F3): 343 of 344 suites pass; `test-progress-unify.js` is always skipped. On a computer with 8 GB use `--jobs 2` (11 minutes).
- `test-far-flights.js` fails by chance now and then (titan_landing home on day 3258, not 3250), on `main` as well: something on the way draws a random number. Not looked into yet.
- `test-throttle.js` is a stopwatch and can fail only because the computer is busy. Run it alone before believing it.
- The browser test scripts and ready-made test pages are only on the owner's main computer, not in the repo.

## How the owner works

- Commit and push only when the owner says so.
- Desktop only: no phone layouts or checks.
- The owner tries things in a real browser, then ticks them off.
