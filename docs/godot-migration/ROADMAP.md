# Proposed Godot flight milestones

[Study overview](README.md) · **Parked** · [Active HTML roadmap](../../ROADMAP.md)

## First decision

**Start with the last few metres of a Moon landing.** A stock lander drops onto a real patch of lunar ground. Try it with deployed, folded and partially deployed legs. Change the slope, move sideways and try lifting off again. Then fly the last 100 metres yourself. The question is whether you can see, control and explain what happens better than in the current game.

The browser already calculates contact at each foot, the hull and the engine bell. It models leg compression, breakage, sliding and tipping. That makes it a useful comparison and sets a high bar for replacing it. The first native build should be small enough to discard without losing a single feature of the campaign.

| Decision point | What you can actually try | What it earns |
|---|---|---|
| G2 · First comparison | Replay three existing landings and watch the same craft touch down in Godot. | Identify scale, model, camera and contact errors cheaply. |
| G3 · First playable build | Hand-fly the final descent. Compare the existing contact model with Jolt on the same surface. | Decide whether to keep the existing physics, adopt selected Jolt interactions or stop. |
| G5 · Flight demonstration | Launch a rocket you recognize, stage it, reach orbit and dock. | Decide whether native flight adds enough to justify connecting a campaign. |
| G6 · First complete loop | Take a job in a copied career, fly it and see one result posted back to that copy. | Decide whether to maintain optional desktop flight or fund a full native game. |

**Recommended initial commitment** covers G0–G3 only. Keep the Godot project useful as a standalone practice range if the campaign stays in HTML. A full career conversion is a separate decision.

## Parallel development

| Stage | HTML game and Claude | Godot experiment and Codex |
|---|---|---|
| G0–G1 | Continue the existing release plan and owner playtests. Keep the offline build working. | Read a fixed revision. Record reference runs and extract one lander, one terrain patch and three cases. |
| G2–G3 | Keep developing normally. Flag changes to legs, terrain, mass, controls or saves when convenient. | Produce a Windows practice build. Compare playback, physical outcomes and control feel. |
| G4–G5 | Continue the hangar, campaigns, missions and progression. Keep normal release checks. | Import actual vehicle designs. Add ascent, separation, orbit and docking one at a time. |
| G6 | Review an optional export and result importer as a separate change. Keep ordinary HTML flight available. | Return a validated flight result to a disposable career copy. Test cancel, crash and duplicate delivery. |
| G7 onward | Keep shipping the browser game until an explicit change of direction. | Expand only the features that earned their place. Recheck against the current game before any switch. |

See [compatibility](COMPATIBILITY.md) for branch isolation and [the baseline](BASELINE.md) for reference cases, comparison targets and test evidence.

## First playable milestone

### G0 · Establish the comparison

1. Use a clean checkout of the [recorded revision](BASELINE.md) and a separate one for the latest main if it has advanced. Record each commit and save version. Build with `node build.js` and check syntax with `node --check build/game.js`.
2. Run `node tests/run-gate0-evidence.js --jobs 4 --output gate0.json` in the reference checkout. Record failures, skips and reruns separately. Check the offline HTML in Firefox. Preserve a copy of that build with its commit and test results.
3. Choose the stable Godot 4 .NET editor, compatible SDK, matching export templates and Jolt settings together. Record exact versions. Produce a Windows build that starts outside the editor and runs offline.
4. Capture the browser baseline on the target PC before changing physics. Use the same camera framing, terrain and resolution planned for G2.

**Exit check.** A fresh checkout reproduces the browser baseline. The standalone Godot build opens independently. Running either leaves the other installation and its save storage untouched.

### G1 · Capture three Moon landings

Adapt the existing [joint tests](https://github.com/shamusshafer-ops/Orbital-Ventures/blob/b26d556cf59dd2d3e204f05d347694237e411afd/tests/test-joints.js) through an external runner using the test harness. Use the stock lander, standard descent engine, 500 kg remaining fuel, latitude 0.7°, longitude 23.5°, 3 m above local terrain and 0.5 m/s downward relative to the surface. Record the simulation time, local surface velocity and actual sampled heights. A screenshot alone cannot reproduce the test.

| Case | Initial condition | Required browser result |
|---|---|---|
| L1 | Legs fully extended | Soft landing. |
| L2 | Legs fully retracted | Hard landing or crash with an explanation involving the legs. |
| L3 | Legs stuck halfway | No soft landing. Explain why the legs failed. |

Capture the full state and commands as well as the outcome. Preserve the test's 0.02 s approach steps and 0.05 s contact calls. The contact solver internally substeps at 1/200 s. Record actual step durations so later playback can distinguish solver error from timing error.

**Exit check.** Replaying each case twice from a clean process reproduces its grade and event order. The package contains the design, surface patch, input log, expected traces and provenance. No player save is needed.

### G2 · See the same landing in Godot

Export the stock lander with articulated legs from the existing Blender scripts. Include the feet, engine bell, hinge axes, deployment limits and a simple collision representation. Import the recorded terrain patch with its original elevation samples. Drive the model from the recorded poses before enabling any native interaction.

Provide pause, step, replay, chase and close foot-level views. Overlay contact points, center of mass, remaining fuel, vertical and horizontal speed, tilt and flight time. Make the overlay optional. Include a short clip or matching stills from both builds in the review.

**Exit check.** At the same recorded instant, touchdown occurs at the same foot and location. The model faces the correct direction. The bell, legs and surface line up within the agreed scale tolerance. Clearly label this build as playback.

### G3 · Fly it and test the value of Jolt

Build the final 100 m of powered descent with manual throttle, attitude, leg deployment, reset and a repeatable automatic approach. Translate the narrow free-flight and local terrain calculations needed here. Keep the current 20-second leg travel and distinguish a moving leg from a locked one.

Start with a direct C# implementation of the existing contact behavior. Then try a Jolt variant behind a selectable setting with the same initial state, gravity, thrust and controls. Model the current leg limits and failure rules explicitly. A generic rigid-body collision does not determine how much load a leg can take.

Add four cases using captured reference results. Run a sloping landing, a sideways skid, an early contact during deployment and a throttle-up that returns the craft to free flight. Record the first contact, last contact, tilt, slip, damage, propellant use, final grade and reason. A replay button must restore the exact starting conditions.

**Owner playtest.** Try a normal landing, deliberately delay the legs and then try to rescue a drifting touchdown. Can you see which foot hit first, understand what broke and improve the next attempt? Does it feel responsive at your normal resolution?

**Decision.** Advance if the desktop version delivers a specific benefit you can name and preserves the reference behavior where intended. Keep the custom solver if it works better. If the only benefit is a better camera, carry that idea back to HTML and decide whether the experiment should end there.

## From practice flight to a career

### G4 · Fly a rocket from the current hangar

**G4a · Import one complete vehicle.** Start with the `first_sat` two-stage vehicle in `tests/test-hand.js`. Use the game's resolved mass and engine data. Reproduce the same part IDs, stage sequence, nozzle directions, fairings and attachment transforms on the pad. Then import a user-designed variant with asymmetric external equipment. Check center of mass and steering authority before flying.

**Scale trap.** The browser's `VEHICLE_SCALE=3` enlarges the rocket in the launch scene. Its separation visuals compensate for this. Export physical dimensions in metres. Validate the diameter, height, engine positions and separation distances independently. Keep camera framing separate from physics and never apply the visual multiplier to a force or collision shape.

**G4b · Fly the two stages.** Port the relevant atmosphere, engine, fuel, balance, wind, steering, guidance and staging calculations. Keep each intact assembly as one body with a changing mass and inertia. Split at actual separation or failure. Start with simple collision shapes for discarded pieces. Check that there is no unintended impulse, lost mass or second copy of a released part.

**G4c · Respect the hardware.** Test an early programmed launch, a steerable vehicle flown by hand and an automated repeat flight. Use one flight model for the same vehicle and command history. An unlocked control should work because the corresponding hardware is fitted. Preserve performance limits, loss of control and failure explanations.

**Exit check.** Compare the recorded throttle and control inputs, peak dynamic pressure, staging times, propellant remaining and orbit achieved. Verify a clean launch and a deliberate failure. The native build can show a debrief, with no effect on a browser career.

### G5 · Reach orbit and make contact

**G5a · Continuous flight.** Carry position, velocity, time, attitude, propellant and craft identity from cutoff to Earth orbit. Coast for one revolution, accelerate time, return to normal speed and perform another burn. Compare one unaccelerated run with the accelerated run at the same simulation time.

**G5b · Docking.** Bring two craft together in a local frame. Try a centered approach, glancing strike, excessive closing speed and misaligned ports. Retain the current capture and damage rules until a change is reviewed. Then test separation and re-docking. Count fuel before and after any transfer.

**Exit check.** No visible jump at the switch into orbit or proximity flight. One vehicle cannot occupy two ports. A failed docking cannot award fuel or mark the craft as attached. A detached stage cannot reappear. Owner review covers control feel, maneuver prediction, time warp and docking.

### G6 · Prove one safe career round trip

Use one uncomplicated, uncrewed job in a **disposable copy** of a career. Begin in shadow mode, where Godot submits a proposed result and HTML displays the differences without applying them. Then test the full loop against that copy. Keep the regular in-browser launch path available.

1. **Prepare.** HTML creates a unique flight ID bound to the source save revision, design, mission, clock, resolved risks and starting resources. Preserve a preflight checkpoint and record which costs and commitments have already been applied.
2. **Fly.** Manually export a small job file, open it in Godot and return a result file. This first integration uses two programs and a manual handoff. It avoids reliance on a live link between a local browser file and a Windows process.
3. **Validate.** HTML checks the pending ID, source revision, input fingerprint, supported schema, time, mass, tank limits, event order and terminal state. Reject stale or impossible results with a clear reason. The result contains flight evidence. HTML calculates payment, reputation, research, losses and time effects.
4. **Settle once.** Route the result through the existing launch transaction. Persist the completed ID with the resulting campaign state. Restore and retry safely after interruption. Check that one flight creates one expense, one outcome, one clock advance and at most one surviving craft.
5. **Recover.** Test a crash before takeoff, a crash after staging, duplicate import, wrong save, another mission with the same craft, edited input and a changed browser version. Permit resuming or restoring the disposable checkpoint. Never silently reroll a resolved failure.

**Exit check.** Complete one success and one loss, save and reload each, then import the same result again. Money, roster, inventory, time and craft count remain correct. Canceling a job preserves the source career. Decide whether two programs are pleasant enough for actual use before investing in a launcher.

### G7 · Choose the endpoint

| Option | When to choose it | Maintenance consequence |
|---|---|---|
| Keep a practice range | The physics experiments teach us something, but the browser is more enjoyable overall. | Stop native feature expansion. Preserve the reference tools and useful findings. |
| Optional desktop flight | Hands-on flight is better and the handoff is acceptable. | HTML remains the career. Maintain a small supported mission list, versioned file exchange and browser fallback. |
| One native game | You want a seamless design-to-flight experience and accept substantial additional work. | Port the remaining systems in complete playable steps. Budget for UI, save recovery, progression and repeated testing. |

For the full native option, implement these in order and reassess after each playable step.

- **G7a · Opening campaign.** Headquarters, calendar, a contract, research, hiring, production, working hangar and debrief. Play from a fresh start through first orbit, including a failed launch, recovery and a pending decision reloaded from disk.
- **G7b · Routine operations.** Delegation, teams, investigations, fleet, simultaneous jobs and service income. Reconcile a reference career month by month. Verify that manual takeover works on capable craft and delegated flights still use the correct hardware.
- **G7c · Near-Earth operations.** Crew, life support, rescue, EVA, transfer, stations, reentry and recovery. Test a crewed mission with a diversion and one outpost resupply.
- **G7d · Other worlds.** Moon round trip first, then Mars and atmospheric landing, then the rest of the current destinations, deep-space missions, long-term outposts and career endings. Use a per-world coverage list. Distinguish existing features from planned HTML additions such as OV-P4e and OV-P4f.
- **G7e · Release decision.** Reconcile all supported routes against the latest browser build. Verify native offline installation, saved games, failure recovery and full playthroughs. Keep the last working browser build and its matching saves available. Retire browser development only by a separate owner decision.

**Effort and stop points.** G0–G2 form the smallest useful review. G3 is the first substantial coding commitment because it needs controllable flight and two contact implementations. G4–G5 represent several additional builds with broader dependencies. G6 carries the greatest save and recovery risk. G7 is a separate game-scale project. After G2, use actual capture, model conversion, test and playtest time to estimate the next step. A calendar date for full parity would be speculative today.
