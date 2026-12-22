> **Retired December 22, 2026.** Kept for reference. The only work list is [ROADMAP.md](../../ROADMAP.md); see [where items went](README.md).

# Orbital Ventures · Company redesign roadmap

**Independent initiative · December 19, 2026 · Baseline [d1ed5d2](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/d1ed5d21db1624ae7e825489e3615bdfdba5a2f1)**

[Read the game design document](../company-redesign/README.md) for the experience, department map, examples, balance principles and existing-system decisions. This file is the only work list for this initiative. No tasks or completion marks carry over from the older roadmaps. Their milestone, gate and phase numbers are independent.

**Current state** — Design direction agreed. Initial specification written. Phase 1 is underway. OV-C1.1 through OV-C1.5 are implemented and headless-tested. The owner is running the Phase 1 exit check in the browser. OV-C2.1, the route inventory, is done; see [ROUTES.md](../company-redesign/ROUTES.md). OV-C2.2, the shared shell, is done. OV-C2.3, the opening path, is done. OV-C2.4, time and attention, is done. OV-C2.5, the bench and guide, is done. **The launch-site graphics pass the owner asked for is done (`0e20920`): 209 of 211 suites pass, one intentional skip, one known random failure (`test-station-economics.js`); bot seeds 2/3/5 to 1946 match the previous commit. The performance pass on lag the owner reported is done: 3D shader programs are now built in the background (`src/gpu-warm.js`), so launches no longer freeze. OV-C2.6, the department moves, is built. The owner runs the Phase 2 exit check in the browser. OV-C3.1, Finance, is built. OV-C3.2, the first persistent customer, is built. Next is OV-C3.3**. Paused December 21, 2026 at the owner's request. **Waiting on the owner:** the Phase 1 and Phase 2 exit checks in the browser, and whether to keep the Blender bench parts (branch `blender-rocket-parts`, `ae79618`, not merged; see the decision log). OV-C3.3 does not depend on either. Keep expansion paused while the fundamentals are changing. There is no release deadline or requirement to recruit players.

| Phase | Outcome | Depends on | Status |
|---|---|---|---|
| [1. Foundation and correctness](#phase-1) | Trust a quote, an outcome and a recovery path | Reviewed baseline | Built, owner exit check open |
| [2. Interface redesign](#phase-2) | Run the opening from Headquarters | 1 | Built, owner exit check open |
| [3. Company management](#phase-3) | Compare real promises and competing uses of capital | 1–2 | In progress: C3.1 and C3.2 done |
| [4. Engineering and production](#phase-4) | Run repeatable products and delegate routine jobs | 1–3 | Planned |
| [5. Campaign progression](#phase-5) | Sustain meaningful decisions across a roughly twenty-hour career | 3–4 and working opening | Planned |
| [6. Personality and immersion](#phase-6) | Remember people, rockets, places and consequences | Stable identities, events and pacing from 1–5 | Planned |
| [7. The final frontier](#phase-7) | Make distant operations strategically worthwhile and finish a career | 1–6 | Planned |

### How to use this file

Pick the first unchecked item in the active phase. Complete one playable change at a time. Mark an item done only with a commit reference, the affected scenario and evidence. Record partial work under the item. A phase closes when its exit check passes. Sketching later screens is fine. Do not implement later dependencies by inventing placeholder payouts, forecasts or capability bonuses.

When the owner changes direction, revise the linked design and the affected entries here. Add a dated decision at the bottom. Do not synchronize checkboxes into other roadmaps. Keep source, tests and build artifacts under existing repository conventions.

<a id="phase-1"></a>
## Phase 1 — Foundation and correctness

**Player outcome.** I understand what I am buying, what could go wrong and how to fly again. This phase fixes incorrect results and misleading advice before balancing prices.

- [x] **OV-C1.1 · Reproduce and reconcile the flight quote.** Add fixtures for the stock Engineer rocket and an eligible First Satellite build with rehearsal on and off. Compare the itemization in the commitment, bench, forecast and settled job. Include preparation time, test and rehearsal expense, paid hulls, stock credits, mandates, parallel work, windowed flights and recurring cash flow. Split direct contribution from company cash change. Show a successful loss-making job as financially negative even if technically ready.
  - [Implementation 3680649](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/3680649b50145ba07ae546520c1d03432293fde6) · 2026-12-19. Stock Engineer now shows +$0.66M or −$0.06M on success beside the technical decision. The First Satellite fixture charges the ordered $3M rehearsal even after changing the draft. Covered ready hulls, prepaid stock, window waits, concurrent commitments, mandate timing and settlement.
  - Build parity passed. [Quote tests](../../tests/test-gate1-quote-contract.js) 38/38 and [go/no-go tests](../../tests/test-go-no-go.js) 47/47. Full headless run 200/201 with one known skip and no unexpected failures. The harness verified the rendered amounts. Browser layout remains unverified because the runner could not bind localhost (EPERM). Keep the browser check open for the Phase 1 exit.
- [x] **OV-C1.2 · Repair the result and next-action sequence.** Branch on success, partial, loss, hold and insolvency. Explain earned learning and uncertain evidence. Prioritize an affordable remedy, a specific earning job or the existing Standard recovery path. Remove “Put the payout to work” after a zero payout. Do not let a dismissed checklist prevent an actionable result.
  - [Implementation 9725c41](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/9725c412eac4f0e8e43fece4d64ddafeca3b277a) · 2026-12-19. The Last Flight card keeps proceeds and next actions visible after the guide is dismissed. Reviewing an inspection costs nothing. Guidance accounts for the time and cash needed to fly again, updates when evidence arrives and yields to weather and insolvency decisions.
  - Replayed 200 seeded Engineer openings, 100 each with and without static fire. All 45 losses and 16 partial results changed from a payout prompt to inspection review. The 139 successes kept their research option. Outcomes, balances and learning credits matched the previous build in all 200 runs.
  - [Post-flight checks](../../tests/test-post-flight-guidance.js) 29/29, including a cheaper job, a paid replacement hull, save and reload, weather recycle, an underfunded success and exhausted loans. Build parity passed. Full headless run 201/202 with the known F4 skip and no unexpected failures. Browser layout remains open for the Phase 1 exit because the runner could not bind localhost (EPERM).
- [x] **OV-C1.3 · Separate playback from decisions.** Audit every gameplay branch tied to animation. Preserve policy choices, weather, live calls, reserves, orbit, anomalies, rescue, mandates, crises and annual objectives with instant or reduced playback. Separate cosmetic draws from outcome draws where needed. Give headless automation its own explicit answering behavior.
  - [Implementation 35a8be8](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/35a8be886921cd1fce56791e6111e9b7fd9548e7) · 2026-12-19. Instant playback uses the same decision panels and commands as the overlay. Policy and onboard AI keep their existing authority. Calendar decisions wait for foreground launches. Save v78 records the campaign random sequence independently of graphics and audio. The harness and autoplay bot choose their own answers explicitly.
  - [Playback checks](../../tests/test-playback-decisions.js) 111/111. Covered four launch policies, a weather hold crossing New Year, a switch to instant mode on reload, an orbit change followed by an anomaly, reserve use and crew rescue. Replayed 200 seeded Engineer openings with forced weather and live calls across animated, reduced-motion and instant playback. All matched on outcome, cash, dates, hull status, receipts and next draw (122 successes, 59 losses, 19 partial results). Autoplay with seed 4 and Manual policy to 1945 produced identical summaries in animated and instant mode.
  - Build parity passed. Full headless run 202/203 with the known F4 skip and no unexpected failures. The satellite quote fixture selects the planned orbit to exclude the optional 5% orbit raise bonus. The Mars cargo fixture explicitly answers annual reviews. Browser layout and keyboard use remain open for the Phase 1 exit because the runner could not bind localhost (EPERM).
- [x] **OV-C1.4 · Bound family benefits.** Add regression cases for unchanged hardware, a cosmetic rename, duplicate registration, tank adjustment and an added stage. Prevent unrelated designs retaining full heritage and prevent duplicate maiden bonuses. Freeze the relevant configuration on commitment. Leave the full fleet editor for Phase 4.
  - [Implementation a619fea](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/a619fea8d973473753cbcfac3b03fdecf8d3cbef) · 2026-12-21. Family benefits now follow the hardware. Each family records the configuration it was registered with. The same hardware, tank changes up to 15% and small diameter or fairing changes keep full heritage. Anything larger flies untracked until registered. A derivative on the same core stage inherits the existing 40% of experience. A different core stage inherits nothing. The Families card names what changed and what would carry over.
  - Registering identical hardware returns the existing record, including a retired one, so losses cannot be erased. The maiden premium is paid once per architecture (engines, stage order, strap-ons, modules and crew) and is fixed at liftoff. Save v79. Family bonus sizes are unchanged. The 15% range is a starting judgement for OV-C4.2 to tune.
  - Before the change, registering an identical copy restored the 10% premium, and an unrelated three-engine rocket flown under a proven name kept +12% reliability and an 18% build discount. Also fixed: an untracked flight could be credited to whichever family was selected on the bench when it settled, and families did not remember strap-ons, structure or recovery.
  - [Heritage checks](../../tests/test-family-heritage.js) cover unchanged hardware, rename and livery, duplicate and retired registration, tank changes, added stage, unrelated design, draft edits after commitment, reload and settlement. Autoplay seeds 2, 3 and 5 to 1947 matched the previous build exactly; the bot registers no families. The Families card was checked in Firefox at 1366 px wide.
  - Open for the Phase 1 exit: `run-browser-gate0.js` can now reach Firefox but stops at an opening “close” button that new games no longer show. It fails the same way on the previous build. `test-station-economics.js` fails intermittently on the previous build too (12 of 40 runs).
- [x] **OV-C1.5 · Remove player-facing development text.** Replace milestone numbers and production notes in victory callbacks with the achieved event and a valid next opportunity. Reuse the existing newspaper entry. Save the full retrospective for Phase 6.
  - [Implementation d0e79ac](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/d0e79ac91d4dbfc914165922d87fc6b0aa01fe42) · 2026-12-21. The six landmark screens state what was achieved and take their next step from the advisor, so they cannot point at finished, locked or unaffordable work. Landing and Mars copy follows the route flown. They still file and link the same newspaper entry. Also removed the milestone code in the page title and developer wording in one docking message and one save-load message.
  - [Victory text checks](../../tests/test-victory-text.js) 91/91, including a First Satellite flown through real settlement. 32 of the original 88 failed against the build before OV-C1.4. A scan of every string in `src/*.js` found no other development wording. Full headless run 204/205 with the known skip. The orbit screen was checked in Firefox at 1366 px wide.
  - Found, not changed: the ambition-fulfilled screen never opens because the mission's own milestone screen always takes its place. The log entry still appears. Belongs with OV-C6.4 or OV-C7.4.

**First patch specification.** Start in `src/sim.js` at `launchCommitmentQuote`, `missionNetEconomics` and `missionNetHTML`, then follow the same values into `src/render.js` at `goNoGoHTML`. Extend `tests/test-gate1-quote-contract.js` and `tests/test-go-no-go.js`. First record a failing rehearsal comparison. Derive the UI projection from the underlying itemization. Keep the authoritative settlement and economy constants unchanged unless a separate defect is proven.

| Case at baseline | Expected evidence |
|---|---|
| Stock Engineer, no registered family or test | $0.94M all-in, 65% displayed odds, +$0.66M standalone company change on full success |
| Same design with a static-fire campaign | $1.66M all-in, 70% odds, −$0.06M company change. Both readiness and loss are readable before commitment |
| Eligible First Satellite with rehearsal | Direct spend increases by rehearsal price and preparation increases by its duration. The estimate reflects both, including signed recurring cash flow |
| Existing hull with a weather recycle | No second build charge, same assigned hull, no duplicate flight or receipt |
| Two simultaneous jobs | Shared running costs appear once in the combined cash forecast |

**Exit check.** On the shipped HTML, complete a success and recover from a loss. Save and reload at a pending decision. Replay the same controlled draws with animation on and off. Match decisions, crew, cash, dates and receipts. Verify the Standard recovery route after financing is exhausted. Preserve the baseline test record and account for every changed expectation.

<a id="phase-2"></a>
## Phase 2 — Interface redesign

**Player outcome.** From Headquarters I can see what needs my decision, act on it and return without losing my work.

- [x] **OV-C2.1 · Inventory the existing routes.** Map each tab, Cape building, modal, shortcut, policy, overlay, pop-out and save control to a destination in design §4. Capture the fresh start, blocked bench, ready hull, pending decision and mature company before changing the shell. *Done December 21, 2026 in `4517c04`: [ROUTES.md](../company-redesign/ROUTES.md), `baseline/` and `tests/test-route-inventory.js` (195/195). Full sweep 204/206 with one known skip; the one failure, `test-decision-loop-phase0.js`, is random and fails 4 in 40 on both this build and the one before OV-C1.4.*
- [x] **OV-C2.2 · Build the shared shell.** Establish the left navigation, top time and cash bar, view density, keyboard route, back behavior and accessible alternatives to the Cape. Preserve themes. Keep old controls reachable during transition. Do not maintain two game states. *Done December 21, 2026 in `3c552b2`: `src/departments.js`, `tests/test-shared-shell.js` (48/48). Full sweep 206/207 with one known skip. Bot seeds 2, 3 and 5 to 1947 are identical before and after. Real key presses, 130% zoom and an 820 px window checked in Firefox. The owner approved the direction. Production, Operations, Personnel, Finance and Company History still open their existing dialogs until OV-C2.3 and OV-C2.6 give them pages. Available counts flight bills on ordered rockets only; other commitments wait for OV-C3.1.*
- [x] **OV-C2.3 · Deliver a complete opening path.** Fresh start → Headquarters → Commercial job → Engineering proposal → Production order → Operations rollout and flight → result → Headquarters. Implement both a losing and a successful path before moving other screens. *Done December 21, 2026 in `86d49cd`: `src/pages.js`, `tests/test-opening-path.js` (71/71), which walks one loss and one success using only the buttons each page shows. Full sweep 207/208 with one known skip. Bot seeds 2, 3 and 5 to 1946 are identical before and after. Both walks were repeated in Firefox at 1366×768 and 1920×1080 with flight animation off. The bench keeps its own go/no-go and result card until OV-C2.5. `test-station-economics.js` fails at random on this build and the one before it.*
- [x] **OV-C2.4 · Consolidate time and attention.** Add the event timeline, low-cash forecast, inbox, one recommended action and explicit stop reasons. Link to the exact job or hull. Group routine notices. Revalidate pending items and eliminate duplicates. *Done December 21, 2026 in `e19e8f2`: `src/attention.js`, `tests/test-attention.js` (38/38). Full sweep 208/209 with one known skip. "Next event" counted days but advanced months; it now lands on the day. Nine bot seeds to 1947 average 16.4 flights, up from 13.7, and none goes bankrupt. With the old stepping restored, seeds 2, 3 and 5 match OV-C2.3 exactly. Headquarters checked in Firefox at both sizes. On the bench, the Next step card and Up Next still sit below the fold until OV-C2.5. Production lanes on the timeline wait for scheduling in Phase 4.*
- [x] **OV-C2.5 · Recompose the bench and guide.** Keep the rocket, limiting requirement, quote and next decision visible together. Teach the heavier Sounding Rocket payload using the player's actual configuration. Preview resize, then let the owner solve Reach Space unaided. *Done December 21, 2026 in `1ddddae`: `src/bench.js`, `tests/test-bench-brief.js` (31/31). Full sweep 209/210 with one known skip. Bot seeds 2, 3 and 5 to 1947 match OV-C2.4 exactly. First Flight, Sounding Rocket and Reach Space checked in Firefox at both sizes; at 1366×768 the last line of the Sounding Rocket quote runs about 14 px below the fold. Crewed and multi-leg jobs, the pop-out and dragging onto the larger drawing were not checked in a browser.*
- [x] **OV-C2.6 · Complete department moves.** Finish Finance, Research, Personnel, Infrastructure, Solar System and Company History. Preserve expert tools and all save paths. Remove replaced routes only after checking the inventory from C2.1. *Done December 21, 2026 in `4a14c65`: `src/company-pages.js`, `tests/test-company-pages.js` (45/45). Four new pages replace five dialogs and the everyday Chronicle; Research and Solar System gain a lead for the job in hand. Full sweep 212/213 with one intentional skip. Bot seeds 2, 3 and 5 to 1944 are identical before and after. All six screens photographed in Firefox at 1366×768 and 1920×1080. Finance had understated base overhead after the Pioneer era, because it left out the era cost growth the clock charges; it now matches the top bar. Rivals and Doctrine are still dialogs.*

**Exit check.** On 1366×768 and 1920×1080, follow the opening via visible controls. Verify keyboard focus, zoom, contrast, compact and expert views, reduced motion, 3D fallback and return from a saved draft or pending flight. No mandatory action is obscured. Record actual minutes and the first hesitation. Compare identical orders before and after the shell change for unchanged simulation results.

<a id="phase-3"></a>
## Phase 3 — Company management

**Player outcome.** A customer is a relationship and a promise competes for resources. Having cash creates choices.

- [x] **OV-C3.1 · Establish Finance.** Connect cash, contracted income, overhead, debt service, outstanding commitments and capital spending to dated ledger entries. Compare actuals with forecast, explain variance and show the next low point. Keep contingent revenue separate. *Done December 21, 2026 in `43b7961`: `src/ledger.js`, `tests/test-finance-ledger.js` (34/34). Every payment is booked where it happens; running costs are totalled by month. Each month keeps the forecast from its first day, and Finance explains the difference line by line. Full sweep 213/214 with one intentional skip. Bot seeds 2, 3 and 5 to 1944 are identical before and after, and all 24 monthly books balance to within a cent. Finance photographed in Firefox at 1366×768 and 1920×1080. The forecast covers running costs and ordered rockets; it does not predict spending the player has not decided. Developer-menu cash shows as Not itemized.*
- [x] **OV-C3.2 · Make the first customer persistent.** Use Weather Satellite Operations as the first service from offer to renewal. Preserve existing economics initially. Track identity, deadlines, capacity, receipts, failure and recovery. Compare a delivery, a missed service and a recovery. Introduce a visible renewal consequence only after the record reconciles. *Done December 21, 2026 in `391ffaa`: `src/clients.js`, `tests/test-clients.js` (45/45). The National Weather Service keeps a record of every contract, promise, attempt and payment, and Commercial leads with what it is owed. The one consequence: a term with its promises kept renews at the same fee instead of 15% lower; a late or missed delivery risks that, and two on time in a row win it back. A customer who cancels no longer charges reputation for the delivery already posted. Other service contracts are unchanged: six simulated years match OV-C3.1 exactly, as do bot seeds 2, 3 and 5 to 1944. Bots do not reach weather contracts, so the value of the kept fee over a whole career is not measured. A late delivery still pays in full, as before.*
- [ ] **OV-C3.3 · Build the Commercial comparison.** Compare two jobs against one eligible vehicle and available windows. Show obligations displaced, margin, readiness and client impact. Generalize the proven service flow to communications and imaging, then applicable station and base clients. Preserve special contract rules.
- [ ] **OV-C3.4 · Make expansion compete with work.** Compare keeping reserves, hiring, buying capacity, investing in research and committing to a rival first. Use dated scenarios and existing production capacity. Show our earliest credible launch beside the rival estimate. Explain what is still worth earning after losing.
- [ ] **OV-C3.5 · Exercise recovery.** Test late work, loss, debt, declining a contract, insolvency and reorganization with live obligations. Explain what survives, what is suspended and when operations resume. Avoid an invisible second penalty for the same event.

**Exit check.** From the same constrained save, choose the service job in one run and the development slot in another. Compare delivery timing, renewal, treasury and rival position. Trace every difference to a decision or documented event. Reload before and after settlement to verify a single payment and customer update. Both strategies must have a credible use case.

<a id="phase-4"></a>
## Phase 4 — Engineering and production

**Player outcome.** I can build a launch vehicle into a dependable business, replace it deliberately and trust delegated work.

- [ ] **OV-C4.1 · Build the fleet registry.** Present draft, family, revision, order, hull and flight as linked records. Include flight history, cost, contribution, qualification, condition, location and retirement. Preserve serials and the distinction between blueprints and actual hardware.
- [ ] **OV-C4.2 · Add the revision comparison.** Build on C1.4. Explain what changed, what evidence transfers and what must be qualified. Compare cosmetic changes, a modest stretch, an upper-stage replacement and an unrelated design. Confirm the first suggested family does not accidentally inflate startup revenue.
- [ ] **OV-C4.3 · Unify testing and evidence.** Group engine stand work, per-build qualification, mission rehearsal, company research and investigations. Show scope, eligible hardware, cost, time and net effect after caps. Separate operational anomalies from hardware reliability.
- [ ] **OV-C4.4 · Plan production runs.** Compare new build, stock, refurbishment and eligible purchase. Queue a batch of identified hulls. Explain line conflicts and material use. Support pause, resequence and cancellation with explicit financial consequences.
- [ ] **OV-C4.5 · Delegate a proven service.** Start with one recurring uncrewed customer and one revision. Require explicit limits on spending, reserves, odds, dates and policy. Stop before an unauthorized decision. Surface a changed fault or conflicting pad booking. Reuse the manual transaction path.

**Exit check.** Run three deliveries manually and under a matching standing order using controlled draws. Compare dates, expense, hull histories and payments. Introduce a fault and a schedule conflict. Delegation must stop in time for a decision. Retire the family and confirm old records remain legible.

<a id="phase-5"></a>
## Phase 5 — Campaign progression

**Player outcome.** A full exploration career has roughly twenty hours of changing problems. A specialist can pursue a shorter ambition and keep operating.

- [ ] **OV-C5.1 · Establish checkpoints.** Use the nine bands in design §8. Record owner time at first launch, first satellite, sustained service, crew orbit, lunar landing, scaled operations, sustained Mars work, outer-system activity and retrospective. Preserve starting settings and strategy.
- [ ] **OV-C5.2 · Measure the opening and first satellite.** Compare Napkin and Engineer, at least one loss streak, conservative testing and aggressive development. Log affordable retries, reorganization, unproductive waits and the cost jump to orbit. Adjust one source of difficulty at a time.
- [ ] **OV-C5.3 · Test economic alternatives.** Compare a service specialist, an exploration program and an infrastructure operator. Measure capacity utilization, income mix, unspent cash relative to the next objective, chosen investments and abandoned commitments. Diagnose dominant strategies before changing costs.
- [ ] **OV-C5.4 · Audit progression and rival pressure.** Verify frontier advancement, research and crew readiness, science supply, scheduling and the first actionable race. Test Multi-Day before Crewed Orbit against actual orbit requirements. Keep feat credit distinct from contract payout.
- [ ] **OV-C5.5 · Tune interruptions and downtime.** Measure time spent solving problems versus advancing to known events, reopening unchanged panels and answering routine notices. Preserve room to run a business while distant missions travel. Repeat the same scenarios after each tuning change.

**Exit check.** Complete an owner-timed career or a continuous sequence of its saved sessions. Compare actual active hours with the targets and explain deviations worth keeping. Identify the recurring decision in each band. Demonstrate at least two viable strategies with different costs and advantages. An automated calendar alone cannot close this phase.

<a id="phase-6"></a>
## Phase 6 — Personality and immersion

**Player outcome.** I can explain how this particular company became successful and remember the people and machines involved.

- [ ] **OV-C6.1 · Connect the company record.** Link settled events to named vehicles, people, customers, rivals, facilities and prior incidents. Protect facts through reload, retirement and later redesign.
- [ ] **OV-C6.2 · Let the Cape grow.** Tie visible facility changes to actual construction and operation. Frame the same recognizable rocket on the bench and pad. Keep fallback views and routine-flight shortcuts.
- [ ] **OV-C6.3 · Make a failure and comeback memorable.** Revisit the affected stage, show the investigation and reveal what changed on the next attempt. Respect uncertain evidence and the actual outcome. Preserve safety decisions in every playback mode.
- [ ] **OV-C6.4 · Personalize milestones and review.** Promote the newspaper, compare promises with delivery and highlight the people who mattered. Summarize quiet years compactly while preserving objective selection. Let the owner trace a headline back to evidence.
- [ ] **OV-C6.5 · The Quiet One, first version.** An engineer asks once, early on, to add a few spare kilograms to a flight already being made: a small probe with no fee and no reputation. Declining is final. If accepted, the player writes one line for its plate, which the game stores and does not mention again. Listening costs a small amount every month, shown in Finance as a single line, *Listening*, that can be cut at any time. It sends one short message a year. Never hint that cutting it is wrong. **Keep-or-drop test:** does the owner hesitate before cutting the line in a bad month? If not, drop the idea and C6.6 and C7.6 with it.
- [ ] **OV-C6.6 · The Quiet One, the long years.** Only if C6.5 passes. Messages grow shorter and rarer over the decades as the signal delay grows. The engineer who asked becomes its keeper, ages, trains a successor and retires. If the player stops paying, nothing dramatic happens. Listening can be paid for again years later and may not be answered; say that the outcome is uncertain, without giving odds. Model the probe and its readable plate in Blender.

**Exit check.** From a mature save, find a retired rocket, its successor, a lost flight, a person who contributed and a change financed by company earnings. Verify the newspaper and annual review against source records. Changing presentation cannot alter the outcome.

<a id="phase-7"></a>
## Phase 7 — The final frontier

**Player outcome.** Orbital infrastructure changes which promises I can keep. A long career has a satisfying conclusion.

- [ ] **OV-C7.1 · Explain a difficult route.** Show outbound and return legs, stack mass, closest shortfall, tracking, crew requirements and dates. Preview how a downstream fix changes earlier stages. Replan a missed window with the actual hull.
- [ ] **OV-C7.2 · Demonstrate infrastructure value.** Compare a direct plan with a depot or assembly plan for the same job. Include tanker deliveries, docking, supplies, losses, operating expense and failed rendezvous. Identify what became possible or cheaper.
- [ ] **OV-C7.3 · Close the operating cycle.** Run a station service, lunar delivery, Mars crew or cargo exchange and an outer-system supply case. Include shortage, local production where available, customer settlement, mothballing and restart.
- [ ] **OV-C7.4 · Complete the career.** Retain existing ambitions. Offer a retrospective for a sustained commercial company as well as an exploration achievement. Show fleet economics, people, failures, firsts and remaining possibilities. Support archive, reload and continued play.
- [ ] **OV-C7.5 · Review expansion proposals.** Revisit deferred content only where a demonstrated strategic choice remains missing. Repeat the owner timing and economy check after changing the late game.
- [ ] **OV-C7.6 · The Quiet One, the ending.** Only if C6.5 passes. Late ships can catch the probe: bring it home to a museum, repair it, or fly alongside and leave it be. No choice scores higher. The C7.4 retrospective ends on how far it got, whether anyone is still listening and the line on its plate.

**Exit check.** Compare two routes from the same save, recover from a missed window, settle delayed work once and explain the infrastructure advantage. Reach a retrospective, reopen it and continue playing. Confirm no forced reset, mandatory historical wait or universal interstellar requirement.

## Validation and handoff

| Work | Existing starting points |
|---|---|
| Quotes, launch, onboarding | [Gate 1](../GATE-1-CONTRACTS.md), [Gate 2](../GATE-2-CONTRACTS.md), [onboarding](../../tests/test-onboarding.js), [launch policy](../../tests/test-launch-policy.js) |
| Recovery, finance and customers | [Gate 3](../GATE-3-CONTRACTS.md), [annual review](../../tests/test-annual-review.js), [station customers](../../tests/test-station-customers.js), [base customers](../../tests/test-base-customers.js) |
| Navigation, flight and Cape | [Trajectory](../GATE-5-CONTRACTS.md), [visual rules](../GATE-6-CONTRACTS.md), [browser checks](../../tests/run-browser-gate0.js), [Cape architecture](../cape-3d-architecture.md) |
| Products and operations | [Fleet registry](../../tests/test-fleet-registry.js), [failure learning](../../tests/test-failure-learning.js), [mission mass](../MISSION-MASS-ACCOUNTING.md), [docking](../DOCKING-SYSTEM-SCOPE.md) |
| Pacing and long careers | [Autoplay tool](../../tools/autoplay-bot.js), [frontier](../../tests/test-frontier-era.js), [windows](../../tests/test-window-refresh.js), [chronicle](../../tests/test-chronicle-bookends.js) |

The linked checks are a starting point. Add a focused regression for each new behavior. Keep the single-file release playable. From the repository root, follow the [test instructions](../../tests/README.md). Use a unique temporary evidence path for each run.

```sh
node build.js
node build.js --check
evidence_dir=$(mktemp -d)
node tests/run-gate0-evidence.js --output "$evidence_dir/headless.json"
node tests/run-browser-gate0.js --browser chromium --json-output "$evidence_dir/browser.json"
```

Use Firefox where available as well. Missing browser prerequisites count as unverified. For interface changes also inspect the shipped HTML at both target sizes. Save, close, reopen and resume. Retain the last working build and exported owner save before a format change. Follow the existing [save policy](../SAVE-VERSIONS.md) for version bumps and compatibility messages. Avoid accidental breakage and silent misreads. A deliberately incompatible format must be documented before use.

**Baseline evidence.** The December review of d1ed5d2 found 200 passing headless suites and one known skip. Among 200 controlled stock Engineer attempts, all 45 outright losses led to payout wording. Two staffed Engineer traces reached 1975 with $506M and $982M respectively. Only the first had reached Mars orbit. These are specific reproduction clues, not target failure rates, balance guarantees or estimates of human play time. The prior visual review used earlier captures, so gather a current browser baseline in Phase 2.

**Solo session record.** Copy one row for each significant comparison. Keep active minutes separate from simulated dates. Record the player's intent before advancing time.

| Build and starting save | Difficulty, policy and strategy | Active minutes and game date | Decision and expected consequence | Actual consequence and first friction | Evidence and next adjustment |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

## Decision log

| Date | Decision | Implication |
|---|---|---|
| 2026-12-19 | Owner chose a personal project, company leadership, roughly twenty hours, substantial UI redesign and solo play | Preserve depth, redesign how it is managed, validate through owner sessions |
| 2026-12-19 | Establish a separate seven-phase effort | Existing plans stay intact. This document tracks implementation. Design details live in the companion document |
| 2026-12-21 | Owner will run browser checks personally and asked to start Phase 2 alongside the Phase 1 exit check | Phase 1 stays open until the owner reports. Agents verify headlessly and list what to look at |
| 2026-12-21 | Owner asked for Blender-made rocket parts on the bench, then asked to park them on their own branch while deciding | On `blender-rocket-parts` (`ae79618`, pushed, based on `be0bb7a`): 26 modelled parts, `tests/test-part-art.js` 19/19, full sweep 215/216 with one intentional skip, bot seeds 2, 3 and 5 to 1944 identical. Do not merge without the owner's word. The branch also holds two fixes to carry over even if the art is dropped: the bench draws a V-2 engine and a Castor booster on every design, and blueprint view is dark red. |
| 2026-12-21 | Owner added The Quiet One, an idea proposed by Claude: a probe that never pays and never comes home | C6.5, C6.6 and C7.6. Everything else has a price, deadline or payout; this deliberately has none. Build C6.5 small and judge it before the rest. |
