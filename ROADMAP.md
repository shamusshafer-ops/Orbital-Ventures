# Orbital Ventures · Roadmap

**The only work list for this project.** Start at the first unchecked item and work down. Updated December 22, 2026.

[Design document](docs/company-redesign/README.md) (what the game should be) · [Route inventory](docs/company-redesign/ROUTES.md) · [Finished work](ROADMAP-HISTORY.md) · [Retired plans](docs/archive/README.md)

## At a glance

| Order | Phase | Outcome | Left |
|---:|---|---|---|
| — | 1. Foundation and correctness | Trust a quote, an outcome and a recovery path | Built; owner check is OV-R2 |
| — | 2. Interface redesign | Run the opening from Headquarters | Built; owner check is OV-R3 |
| 1 | [Clear the deck](#clear-the-deck) | One codebase, checked by the owner | 5 steps |
| 2 | [3. Company management](#phase-3) | Compare real promises and competing uses of capital | 3 steps |
| 3 | [4. Engineering and production](#phase-4) | Run repeatable products and delegate routine jobs | 5 steps |
| 4 | [5. Campaign progression](#phase-5) | Meaningful decisions across a roughly twenty-hour career | 5 steps |
| 5 | [6. Personality and immersion](#phase-6) | Remember people, rockets, places and consequences | 6 steps |
| 6 | [7. The final frontier](#phase-7) | Make distant operations worthwhile and finish a career | 6 steps |

**Next to build: OV-R1, OV-R5, then OV-C3.3.** OV-R2 to OV-R4 are the owner's and do not hold up building.

## Rules

- One playable change at a time, in order. A phase closes when its exit check passes.
- Tick an item only with a commit and evidence. Then move the write-up to the end of `ROADMAP-HISTORY.md` and leave one line here.
- Check the code before believing that something is missing or done. Past lists were wrong both ways.
- New ideas go under [Parked ideas](#parked-ideas). They join the sequence only when they solve a problem the owner has met in play.
- No second work list. Evaluations and handoffs may record findings; the resulting work goes here.
- Item IDs are permanent, because commits, tests and notes refer to them. `OV-C` numbers come from the company redesign.
- Physics comes first. If the numbers do not work, change the design, not the rocket equation.
- Do not invent placeholder payouts, forecasts or bonuses to get ahead of a later step.
- Old saves need not keep loading. Still raise `SAVE_VERSION` and record it in [SAVE-VERSIONS.md](docs/SAVE-VERSIONS.md).

## Clear the deck

- [ ] **OV-R1 · Bring `main` and the redesign together.** `main` has two features the redesign lacks: part trade-offs (`6aeeb7d`) and station tiers (`37b00b6`). A trial merge conflicts only in `src/save.js` and `docs/SAVE-VERSIONS.md`, because both sides used save version 78 for different things. Keep the redesign's 78–82 and make part heritage 83. Book any new spending or income in the company ledger. Run the full sweep, then make the result `main`.
  - *Built December 22, 2026 on `roadmap-consolidation`, not yet on `main`.* Neither feature moves cash directly, so the ledger needed no new entries. The bench, checklist, design comparison and resize preview now show the same odds as the go/no-go; they had ignored part choices. `tests/test-redesign-merge.js` 20/20. Full sweep 217/218 with one intentional skip. Bot seeds 2, 3 and 5 to 1947 are identical before and after. **Left: make it `main`, on the owner's word.**
- [ ] **OV-R2 · Owner: Phase 1 exit check.** On the shipped HTML, complete a success and recover from a loss. Save and reload at a pending decision. Confirm that animation on or off gives the same result, and that the Standard recovery route works once loans run out.
- [ ] **OV-R3 · Owner: Phase 2 exit check.** At 1366×768 and 1920×1080, play the opening using only visible controls. Check keyboard focus, zoom, contrast, compact and expert views, reduced motion and the view without 3D. Note the minutes taken and the first hesitation.
  - *Also covers:* the part bench playtest, never done (drag and snap, delete, symmetry, undo, blueprint view, per-stage figures); docking and satellite visuals; the four color themes.
- [ ] **OV-R4 · Owner: keep or drop the Blender bench parts.** They are on `blender-rocket-parts` (`ae79618`). Do not merge without the owner's word. Either way, carry over two fixes: the bench draws a V-2 engine and a Castor booster on every design, and blueprint view is dark red.
- [ ] **OV-R5 · Repair the tools and remove dead code.** Fix the two suites that fail at random (`test-station-economics.js`, `test-decision-loop-phase0.js`). Fix `run-browser-gate0.js`, which stops at an opening button that no longer exists. Replace the 18 SVG `fill="var(…)"` and `stroke="var(…)"` attributes if a browser shows they do not work. Remove the unused `StationScene` and `FlightScene`.

<a id="phase-3"></a>
## Phase 3 — Company management

**Player outcome.** A customer is a relationship and a promise competes for resources. Having cash creates choices.

- [x] **OV-C3.1 · Finance** — `43b7961`
- [x] **OV-C3.2 · First persistent customer** — `391ffaa`
- [ ] **OV-C3.3 · Build the Commercial comparison.** Compare two jobs against one eligible vehicle and available windows. Show obligations displaced, margin, readiness and client impact. Generalize the proven service flow to communications and imaging, then applicable station and base clients. Preserve special contract rules.
- [ ] **OV-C3.4 · Make expansion compete with work.** Compare keeping reserves, hiring, buying capacity, investing in research and committing to a rival first. Use dated scenarios and existing production capacity. Show our earliest credible launch beside the rival estimate. Explain what is still worth earning after losing.
  - *Also covers:* Give Rivals and Doctrine real pages; they are the last two dialogs (Rivals under Commercial, Doctrine under Headquarters, per [ROUTES.md](docs/company-redesign/ROUTES.md)).
- [ ] **OV-C3.5 · Exercise recovery.** Test late work, loss, debt, declining a contract, insolvency and reorganization with live obligations. Explain what survives, what is suspended and when operations resume. Avoid an invisible second penalty for the same event.
  - *Also covers:* The Gate 3 reorganization re-audit that never ran.

**Exit check.** From the same constrained save, choose the service job in one run and the development slot in another. Compare delivery timing, renewal, treasury and rival position. Trace every difference to a decision or documented event. Reload before and after settlement to verify a single payment and customer update. Both strategies must have a credible use case.

<a id="phase-4"></a>
## Phase 4 — Engineering and production

**Player outcome.** I can build a launch vehicle into a dependable business, replace it deliberately and trust delegated work.

- [ ] **OV-C4.1 · Build the fleet registry.** Present draft, family, revision, order, hull and flight as linked records. Include flight history, cost, contribution, qualification, condition, location and retirement. Preserve serials and the distinction between blueprints and actual hardware.
- [ ] **OV-C4.2 · Add the revision comparison.** Build on C1.4. Explain what changed, what evidence transfers and what must be qualified. Compare cosmetic changes, a modest stretch, an upper-stage replacement and an unrelated design. Confirm the first suggested family does not accidentally inflate startup revenue.
  - *Also covers:* Decide whether the slider bench stays beside the part bench, using what the owner found in OV-R3.
- [ ] **OV-C4.3 · Unify testing and evidence.** Group engine stand work, per-build qualification, mission rehearsal, company research and investigations. Show scope, eligible hardware, cost, time and net effect after caps. Separate operational anomalies from hardware reliability.
- [ ] **OV-C4.4 · Plan production runs.** Compare new build, stock, refurbishment and eligible purchase. Queue a batch of identified hulls. Explain line conflicts and material use. Support pause, resequence and cancellation with explicit financial consequences.
  - *Also covers:* Buying materials on a price dip (`buyMaterialDip`) and engine or part stock: make them matter to a production run, or buy automatically.
- [ ] **OV-C4.5 · Delegate a proven service.** Start with one recurring uncrewed customer and one revision. Require explicit limits on spending, reserves, odds, dates and policy. Stop before an unauthorized decision. Surface a changed fault or conflicting pad booking. Reuse the manual transaction path.

**Exit check.** Run three deliveries manually and under a matching standing order using controlled draws. Compare dates, expense, hull histories and payments. Introduce a fault and a schedule conflict. Delegation must stop in time for a decision. Retire the family and confirm old records remain legible.

<a id="phase-5"></a>
## Phase 5 — Campaign progression

**Player outcome.** A full exploration career has roughly twenty hours of changing problems. A specialist can pursue a shorter ambition and keep operating.

- [ ] **OV-C5.1 · Establish checkpoints.** Use the nine bands in design §8. Record owner time at first launch, first satellite, sustained service, crew orbit, lunar landing, scaled operations, sustained Mars work, outer-system activity and retrospective. Preserve starting settings and strategy.
- [ ] **OV-C5.2 · Measure the opening and first satellite.** Compare Napkin and Engineer, at least one loss streak, conservative testing and aggressive development. Log affordable retries, reorganization, unproductive waits and the cost jump to orbit. Adjust one source of difficulty at a time.
  - *Also covers:* 4 of 30 seeded Engineer openings still end in reorganization. If the jump to First Satellite is the cause, one paid job at about 8,000 m/s would smooth it.
- [ ] **OV-C5.3 · Test economic alternatives.** Compare a service specialist, an exploration program and an infrastructure operator. Measure capacity utilization, income mix, unspent cash relative to the next objective, chosen investments and abandoned commitments. Diagnose dominant strategies before changing costs.
  - *Also covers:* Too much late-game cash: engaged programs held decades of operating costs by 1990. A draft answer, Grand Programs (multi-year capital projects) and outpost leases, exists uncommitted in the owner's local clone from November 19. Review it here before designing a new one.
- [ ] **OV-C5.4 · Audit progression and rival pressure.** Verify frontier advancement, research and crew readiness, science supply, scheduling and the first actionable race. Test Multi-Day before Crewed Orbit against actual orbit requirements. Keep feat credit distinct from contract payout.
  - *Also covers:* Bots reach Mars orbit as early as 1966–70: decide whether that is too fast. Measure composite tanks and digital fly-by-wire, which no bot run has reached, and check whether an unstaffed team ceiling still hides part choices.
- [ ] **OV-C5.5 · Tune interruptions and downtime.** Measure time spent solving problems versus advancing to known events, reopening unchanged panels and answering routine notices. Preserve room to run a business while distant missions travel. Repeat the same scenarios after each tuning change.

**Exit check.** Complete an owner-timed career or a continuous sequence of its saved sessions. Compare actual active hours with the targets and explain deviations worth keeping. Identify the recurring decision in each band. Demonstrate at least two viable strategies with different costs and advantages. An automated calendar alone cannot close this phase.

<a id="phase-6"></a>
## Phase 6 — Personality and immersion

**Player outcome.** I can explain how this particular company became successful and remember the people and machines involved.

- [ ] **OV-C6.1 · Connect the company record.** Link settled events to named vehicles, people, customers, rivals, facilities and prior incidents. Protect facts through reload, retirement and later redesign.
  - *Also covers:* Text search over the company record. The archive exists; only category filters do today.
- [ ] **OV-C6.2 · Let the Cape grow.** Tie visible facility changes to actual construction and operation. Frame the same recognizable rocket on the bench and pad. Keep fallback views and routine-flight shortcuts.
- [ ] **OV-C6.3 · Make a failure and comeback memorable.** Revisit the affected stage, show the investigation and reveal what changed on the next attempt. Respect uncertain evidence and the actual outcome. Preserve safety decisions in every playback mode.
- [ ] **OV-C6.4 · Personalize milestones and review.** Promote the newspaper, compare promises with delivery and highlight the people who mattered. Summarize quiet years compactly while preserving objective selection. Let the owner trace a headline back to evidence.
  - *Also covers:* Career records and statistics in the review.
- [ ] **OV-C6.5 · The Quiet One, first version.** An engineer asks once, early on, to add a few spare kilograms to a flight already being made: a small probe with no fee and no reputation. Declining is final. If accepted, the player writes one line for its plate, which the game stores and does not mention again. Listening costs a small amount every month, shown in Finance as a single line, *Listening*, that can be cut at any time. It sends one short message a year. Never hint that cutting it is wrong. **Keep-or-drop test:** does the owner hesitate before cutting the line in a bad month? If not, drop the idea and C6.6 and C7.6 with it.
- [ ] **OV-C6.6 · The Quiet One, the long years.** Only if C6.5 passes. Messages grow shorter and rarer over the decades as the signal delay grows. The engineer who asked becomes its keeper, ages, trains a successor and retires. If the player stops paying, nothing dramatic happens. Listening can be paid for again years later and may not be answered; say that the outcome is uncertain, without giving odds. Model the probe and its readable plate in Blender.

**Exit check.** From a mature save, find a retired rocket, its successor, a lost flight, a person who contributed and a change financed by company earnings. Verify the newspaper and annual review against source records. Changing presentation cannot alter the outcome.

<a id="phase-7"></a>
## Phase 7 — The final frontier

**Player outcome.** Orbital infrastructure changes which promises I can keep. A long career has a satisfying conclusion.

- [ ] **OV-C7.1 · Explain a difficult route.** Show outbound and return legs, stack mass, closest shortfall, tracking, crew requirements and dates. Preview how a downstream fix changes earlier stages. Replan a missed window with the actual hull.
  - *Also covers:* Clickable breadcrumbs on the Solar System map, and a small locator if deep zoom still disorients. Set real coast times (`coastDays`) on one lunar and one Mars mission; no mission uses them yet.
- [ ] **OV-C7.2 · Demonstrate infrastructure value.** Compare a direct plan with a depot or assembly plan for the same job. Include tanker deliveries, docking, supplies, losses, operating expense and failed rendezvous. Identify what became possible or cheaper.
  - *Also covers:* Measure the Depot and Shipyard station tiers, which no bot run has reached.
- [ ] **OV-C7.3 · Close the operating cycle.** Run a station service, lunar delivery, Mars crew or cargo exchange and an outer-system supply case. Include shortage, local production where available, customer settlement, mothballing and restart.
  - *Also covers:* Make local propellant depend on plant output, power and stored fuel instead of research alone. Supply routes between sites belong here.
- [ ] **OV-C7.4 · Complete the career.** Retain existing ambitions. Offer a retrospective for a sustained commercial company as well as an exploration achievement. Show fleet economics, people, failures, firsts and remaining possibilities. Support archive, reload and continued play.
  - *Also covers:* The ambition-fulfilled screen never opens because the mission's own milestone screen replaces it. Export the career record as a shareable page.
- [ ] **OV-C7.5 · Review expansion proposals.** Revisit deferred content only where a demonstrated strategic choice remains missing. Repeat the owner timing and economy check after changing the late game.
- [ ] **OV-C7.6 · The Quiet One, the ending.** Only if C6.5 passes. Late ships can catch the probe: bring it home to a museum, repair it, or fly alongside and leave it be. No choice scores higher. The C7.4 retrospective ends on how far it got, whether anyone is still listening and the line on its plate.

**Exit check.** Compare two routes from the same save, recover from a missed window, settle delayed work once and explain the infrastructure advantage. Reach a retrospective, reopen it and continue playing. Confirm no forced reset, mandatory historical wait or universal interstellar requirement.

## Parked ideas

Not scheduled and not promised. OV-C7.5 reviews this list. Numbers in brackets are the old backlog numbers.

- **Late game:** colony population and typed construction (#21 in the old roadmap); planetary economies, megaprojects, terraforming and interstellar missions (#22).
- **Missions and science:** more committed Mars, crew-vehicle and propulsion choices (87); instrument choices on a precursor flight; confidence ranges on one forecast; biology research (90).
- **Flight operations:** second launch site (30); range conflicts and debris safety (31, 41); wear on reused parts (33); recovery ships (34); recoverable solid boosters; date shown during flight (20).
- **Politics and rivals:** event arcs (52); press conferences (54); negotiated or player-written mandates (55); era limits on parallel programs; joint missions (50); rival mergers and leaks (56, 57); sanctions (58); anniversaries (59).
- **People:** veteran and rookie crews (64); chief designer (66); department lead voices (67); hiring quality (69); strikes (70); astronaut tours (71); named test pilots (72).
- **Orbit and logistics:** depot network view (78); choosing resupply cargo (79); individually tracked satellites and constellations (83, 116); orbital debris (84); famous passengers (85).
- **Sound and pictures:** ambient sound and era music (105); spoken countdown (35); mission patches (42); photo mode (43).
- **Interface:** icons beside every color status (5); plain-language readouts in Basic view; previews before destructive actions (11); autosave interval (21); build codes (22); in-game changelog (23); guide replay (24); performance overlay (25); "2 of 3" synergy hints (91); encyclopedia (101).
- **Ways to play:** Ironman (94), where the rule exists but nothing turns it on; fixed-seed challenges (95), now possible with the saved random sequence; alternate starts (93); difficulty that changes systems (100); content packs (103).

## Checking work

```sh
node build.js && node build.js --check
evidence_dir=$(mktemp -d)
node tests/run-gate0-evidence.js --output "$evidence_dir/headless.json"
```

Add a focused test for each new behavior; see [tests/README.md](tests/README.md). For economy or pacing changes, run `tools/autoplay-bot.js` before and after with seeds 2, 3 and 5. For interface changes, look at the shipped HTML at both target sizes. A browser check nobody ran counts as unverified.

## Decision log

| Date | Decision | Implication |
|---|---|---|
| 2026-12-19 | Owner chose a personal project, company leadership, roughly twenty hours, substantial UI redesign and solo play | Preserve depth, redesign how it is managed, validate through owner sessions |
| 2026-12-19 | Establish a separate seven-phase effort | Existing plans stay intact. This document tracks implementation. Design details live in the companion document |
| 2026-12-21 | Owner will run browser checks personally and asked to start Phase 2 alongside the Phase 1 exit check | Phase 1 stays open until the owner reports. Agents verify headlessly and list what to look at |
| 2026-12-21 | Owner asked for Blender-made rocket parts on the bench, then asked to park them on their own branch while deciding | On `blender-rocket-parts` (`ae79618`, pushed, based on `be0bb7a`): 26 modelled parts, `tests/test-part-art.js` 19/19, full sweep 215/216 with one intentional skip, bot seeds 2, 3 and 5 to 1944 identical. Do not merge without the owner's word. The branch also holds two fixes to carry over even if the art is dropped: the bench draws a V-2 engine and a Castor booster on every design, and blueprint view is dark red. |
| 2026-12-21 | Owner added The Quiet One, an idea proposed by Claude: a probe that never pays and never comes home | C6.5, C6.6 and C7.6. Everything else has a price, deadline or payout; this deliberately has none. Build C6.5 small and judge it before the rest. |
| 2026-12-22 | Owner asked for one clean, linear roadmap | This file replaces the old roadmap, the redesign roadmap, the backlog and the to-do list. Open work was merged into the steps above, parked or closed. See [docs/archive](docs/archive/README.md) for where each item went |
