# Pass-on

Where the work stands, for whoever opens this next. Rewrite it at the end of a session; do not add a second one. The work list itself is [ROADMAP.md](ROADMAP.md), and the rules for each system are in [CLAUDE.md](CLAUDE.md).

**Last updated: December 31, 2026.**

## Where we are

Everything built so far is on `main`, and the owner has reviewed all of it in game (2026-12-31), up to and including the boulders (OV-X7g step 1, `src/boulders.js`). Nothing waits for his try. The last thing added is a small touch he called awesome: the crew's footprints (`src/footprints.js`).

Not checked by the agents, so look here first if something is odd: the right-click cards on the orbit screen; boulders with a landing by hand, in Firefox, and their frame rate on a real graphics card; Codex's rocket detail v1 (draft PR #3, left unmerged as its notes ask) in Firefox and its frame rate.

## What is next

- **Newest (2027-01-01), on `main`, for the owner to try:** ice (OV-X7g step 2, `src/ice.js`). Test page: `Orbital-Ventures-Ice-1971.html`, with buttons that put a lander over the ice. And **Titan's methane lakes** (step 3, `src/lakes.js`), built the same day: see ROADMAP.md for whether they are on `main` and tried. Test page: `Orbital-Ventures-Lakes-1986.html`. With them OV-X7g is complete.
- **Open in the roadmap:** the rest of the goals (OV-X6), coming home by hand (OV-P4c), low orbits that decay (OV-P4d-4), landings through air by hand (OV-P4e), worlds with almost no gravity (OV-P4f), OV-C7.1 and C7.2, and the next chapters of The Quiet One and The Knock.
- **Only the owner can do:** the exit checks OV-R2 and OV-R3, and the play-through of OV-C5.1.

## Build and test

- Build: `node build.js`. It writes `orbital-ventures.html`, which is not in the repo; open that file to play.
- All tests: `node tests/run-gate0-evidence.js --jobs 8 --output FILE` (about 3 minutes, needs several GB of memory; use fewer jobs on a small computer).
- Last full run (2027-01-01, with the lakes): 321 of 322 suites pass. Three failed on one slip in a line of text, were mended and run again; `test-one-builder.js` ran out of time beside the others and passes alone; `test-progress-unify.js` is always skipped.
- `test-far-flights.js` fails by chance now and then (titan_landing home on day 3258, not 3250), on `main` as well: something on the way draws a random number. Not looked into yet.
- `test-throttle.js` is a stopwatch and can fail only because the computer is busy. Run it alone before believing it.
- The browser test scripts and ready-made test pages are only on the owner's main computer, not in the repo.

## How the owner works

- Commit and push only when the owner says so.
- Desktop only: no phone layouts or checks.
- The owner tries things in a real browser, then ticks them off.
