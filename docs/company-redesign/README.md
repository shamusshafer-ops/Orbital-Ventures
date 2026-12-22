# Orbital Ventures · Running a space company

**Game design document · December 19, 2026 · Revision 1**

[Seven-phase implementation roadmap](../../ROADMAP.md) · [Implementation baseline](../../src) · [Existing simulation specification](../../orbital-ventures-systems-spec.md)

This is the design for a new, independent redesign effort. The [project roadmap](../../ROADMAP.md) owns the work list and progress. Earlier roadmaps are in [docs/archive](../archive/README.md). This document describes intended play. Proposed mechanics, screen names and tuning targets do not imply those changes have shipped.

## 1. The company I want to build

It is 1942. I have a small coastal range, an unproven rocket and a handful of chances to make a business out of spaceflight. Twenty hours later I want to be able to point to the vehicle that paid for our first station, the contract that nearly broke us and the people who brought our first Mars crew home.

**The player is the founder and operating head of a space company.** The most interesting question on launch day is often whether this mission deserves the only vehicle I can deliver this month. Engineering makes that choice real.

This is a desktop, single-player passion project. Design for an owner who enjoys deep simulation and returning to a long save. A satisfying campaign is the goal. Store conversion, a public demo, external testers and release deadlines do not determine what gets built. The owner can validate every phase alone.

### Priorities when two features compete

| Design emphasis | Share of design attention | The question to protect |
|---|---:|---|
| Company management | 30% | What should we promise, finance or decline? |
| Engineering | 25% | Which design can deliver it, and what have we actually proven? |
| Operations | 20% | What can fly when, and what could force a change? |
| Research | 15% | Which investment changes what we can offer next? |
| People and history | 10% | Who made this possible and what will we remember? |

Use these weights to break development ties. They are neither timers nor restrictions on how someone plays. A player may happily spend a whole evening on a lander.

Keep the rocket equation, real staging and mass constraints, crew consumables and power, manufacturing lead time, physical hulls, uncertainty, alternate history and the offline HTML build. Preserve specialist detail behind deliberate controls. Do not add destinations, research branches, currencies or a new engine during the foundational work.

## 2. The decisions that make a campaign

| Timescale | What I do | What I see afterward |
|---|---|---|
| One job | Compare a promise with the best available vehicle, change the design or decline, then commit funds and capacity | One order, one vehicle identity, a promised date and cash still available if it fails |
| One launch | Choose tests and operating policy, see the actual rocket leave the pad, respond to exceptional calls | An outcome, an explanation, money received or lost, and a specific next action |
| One operating season | Allocate factory time among customers, qualification and an ambitious first | A changed schedule, customer consequences and the rival's new position |
| One career | Decide what the company will become and which achievements matter | A persistent fleet, evolving Cape, staff histories and a career retrospective |

**Example decision.** We have one factory slot. A weather service renewal pays for overhead if we deliver on time. Our new upper stage needs a qualification flight before the rival's projected lunar attempt. The old launcher can service the client today. The new one could do both jobs later, with greater risk. Show the next three relevant dates, the cash low point and the consequence of each choice. Let the player choose. If running both jobs is trivial, the underlying schedule or economics needs work.

Every major addition should change an actual choice about money, time, capability, a promise or a person. If removing a panel changes no decision, fold it into a record or details view.

## 3. First session and return visits

### The first thirty minutes

Time ranges are observations to test in active play. Never advance a tutorial step just because a timer expired.

| Target | Experience | Evidence the lesson landed |
|---|---|---|
| 0–3 min | Name the venture, choose a forgiving or tight budget, see the pad and a ready A-4 proposal | I know what the first customer wants and how much I can lose |
| 3–10 min | Inspect a viable rocket, name its family or accept a suggested name, compare testing, authorize the build, advance to rollout | I understand the distinction between spending now and paying to fly |
| 10–15 min | Launch, see the outcome, return to one result card | I can explain what happened and choose an affordable response |
| 15–22 min | Take Sounding Rocket or recover from a loss. Compare the last vehicle with the heavier payload | I can identify the binding constraint and change a tank or use the explained resize |
| 22–30 min | Decide whether to earn, research or push toward Reach Space | I have made a plan of my own and can see the next event |

Keep the first rocket flyable. On the baseline stock design, the payload change from 50 to 100 kg reduces available Δv from about 1,934 to 1,887 m/s. Sounding Rocket requires 1,900. Previewing 2.0 to 2.1 t of propellant closes the gap. Highlight the tank, thrust-to-weight, cost and performance before applying. Compute this from the actual design. If the player's rocket already fits, celebrate the spare capacity and offer a cost comparison instead.

On a fresh start, put **Found a company** first, with import and simulation assumptions available. Keep Napkin, Engineer and Custom identifiers. Try player-facing descriptions “Founder · room to experiment” and “Engineer · tight budgets.” Separate equation visibility, UI density, animation speed and launch policy. None should silently change the economic difficulty.

### The first bad day

| Result | Lead with | Useful next action |
|---|---|---|
| Full success | Actual proceeds, proven hardware, newly possible work | Compare the next payload or invest surplus after protecting a retry |
| Partial result | What was delivered, what was paid and what remains owed | Resolve any outstanding obligation, rebid or plan another attempt as the contract allows |
| Loss | Failed phase, evidence versus suspicion, cost and current balance | Inspect a suspected flaw, rebuild, or choose an affordable earning job |
| Hold or scrub | Reason, next opportunity, money and time consumed | Continue with the same assigned hull when cleared |
| Insolvency | The precise shortfall and consequences of each remedy | Offer eligible financing or Standard reorganization and show the route back to flight |

A qualifying early loss already earns a learning credit. Show the actual contribution and the final odds on the new proposal. Do not imply luck was pilot error, that a suspected defect is proven, or that a payout exists when it does not. Completion of the opening guide means the player has a viable next plan. Research can wait.

On return, show company, date, last meaningful event, current obligation, reserved cash and the next decision. Resume unresolved launch or reorganization choices before showing ordinary advice. Allow a direct return to the last working view.

## 4. Headquarters and navigation

The Cape is home. The company is visible even when there is no launch in progress. The top bar answers when and how much. The left side answers where. The page answers what needs my judgment.

```text
COMPANY     12 Jun 1958   Cash   Available after commitments   Monthly net   Next event
┌─────────────────┬───────────────────────────────────┬────────────────────────┐
│ Headquarters    │ CURRENT PLAN                      │ NEEDS A DECISION       │
│ Commercial      │ Weather service · 18 days left    │ Resolve pad conflict  │
│ Engineering     │                                   │ Compare two schedules │
│ Production      │       LIVE CAPE / SITE VIEW       │                        │
│ Operations      │     select a facility to open     │ UPCOMING               │
│ Finance         │                                   │ Rollout · crew ready   │
│ More…           ├───────────────────────────────────┴────────────────────────┤
│                 │ Factory  ── OV-4 ──── qualification ─────                │
│                 │ Pad      ────── launch ─────── deadline ─                │
│                 │ Treasury   actual ───────── forecast · low point          │
└─────────────────┴────────────────────────────────────────────────────────────┘
```

The wireframe illustrates priority, not a fixed-width requirement. A fresh company shows a coastal pad, First Flight and a funding summary. A mature company shows exceptions and bottlenecks. A completed capital project changes the site where the game has an appropriate asset. Clicking the same facility or sidebar entry opens the same working view.

### Department responsibilities

These are navigation destinations. Existing staff specialties and department lead bonuses remain simulation data. Do not turn eleven screens into eleven new hiring requirements.

| Destination | Primary decision and information | Default visibility and handoff |
|---|---|---|
| Headquarters | Choose the next company priority from inbox, timeline, Cape and cash forecast | Always. Opens the exact affected record |
| Engineering | Edit parts, compare variants, manage qualification, investigate defects | From start. Send a dated, priced proposal to Production |
| Production | Allocate lines, buy stock, sequence orders, inspect inventory and hull condition | At first build. Release a specific hull to Operations |
| Operations | Assign hull, team, pad, launch policy and flight plan. Manage live flights and arrivals | On commitment. Return the result to Headquarters |
| Commercial | Compare offers, sign or decline, maintain services and see client history | First job available immediately. Open Engineering with the payload selected |
| Research | Choose between solving today's constraint and developing new business | Visible on demand from start, promoted after flight. Preview affected designs |
| Personnel | Hire, train, assign and rest staff, promote leads, review crew eligibility | Promote at a staffing constraint or ahead of crew training. Open blocked job |
| Finance | Inspect ledger, commitments, running costs, reserves, financing and scenarios | Always. Trace every amount to the original job, asset or transaction |
| Infrastructure | Decide whether to expand, supply, mothball or operate sites, stations, depots and bases | Promote on first relevant facility opportunity. Compare funded missions |
| Solar System | Choose route, transfer window, staging location and return options | Promote at first relevant planning problem. Pass selected route to Operations |
| Company History | Revisit firsts, failures, retired vehicles, people, newspapers and ambitions | First recorded event. Link back to surviving assets and people |

Basic pins only relevant destinations. An **All departments** control always exposes the full list with explanations for unavailable actions. Advanced and Expert preserve direct access, equations, diagnostics and compact comparisons. Offer keyboard access and a list alternative to every 3D control. Back must restore the selected job, draft, filters and scroll position. Changing departments never buys, commits, launches or advances time.

### Information and visual rules

- Keep the dark control-room identity, existing themes and condensed labels. Use readable body type and tabular numbers. Reserve the brightest action color for one primary decision in a region. Use text and icons alongside color for danger, caution, readiness and uncertainty.
- At 1366×768, collapse the sidebar and let secondary detail open in a drawer before shrinking the primary decision. At 1920×1080, allow side-by-side plans. Preserve zoom, keyboard focus, visible labels, reduced motion and a useful fallback without 3D.
- On the bench, keep the vehicle large. Show the selected job, the first limiting constraint and what the proposed edit changes. Filter the default parts list to usable options with a clear path to the catalog. Keep every leg available for inspection.
- Replace competing recommendations with one action derived from current state. The checklist, advisor, launch card and inbox can all link to it. A dismissed tip stays dismissed until the player requests help or a materially different constraint appears.
- Pause for an unresolved irreversible choice, an immediate safety decision or a time-critical conflict the standing policy cannot handle. Bundle routine deliveries, routine income and news. Recheck stale items before acting. Show why time stopped and what advancing will pass.

## 5. Money, customers and competition

### A quote the player can trust

One authoritative itemization should serve Commercial, Engineering, the launch decision, Finance and the debrief. Use the game's existing money units. Keep unrounded amounts for arithmetic and round consistently for display.

| Figure | Meaning |
|---|---|
| Cash now | Treasury before this decision |
| Due now | New payment taken on confirmation |
| Due later | Unpaid scheduled build, launch, test, rehearsal, mission and related expenses, with dates |
| Cash low point | Minimum forecast balance through settlement including existing obligations and recurring cash flow. Show uncertainty for conditional receipts |
| Net if successful | Total attributable receipts less total job costs, with company cash flow over the period shown separately |
| Loss case | Cash after the stated failure scenario, including earned partial receipts or recovery credits only when applicable |
| Retry capacity | Can another eligible attempt be funded after existing obligations? Show a dollar gap or the next enabling action |

A paid hull costs money in the job history but must not be charged twice. Reserve is a warning or funding allocation, never an extra expense. For concurrent jobs, apply company overhead once to the calendar. If a fully loaded estimate allocates overhead to a job, name the allocation and keep it separate from direct contribution. Reconcile forecast to actual with dated reasons such as weather delay, stock credit or scope change.

**Worked baseline.** A stock unregistered Engineer flight has $1.60M payout, $0.58M direct expense and $0.36M carrying cost. That is $1.02M direct contribution and $0.66M company gain on full success in isolation. A per-flight static fire adds $0.60M and one $0.12M month. The company result becomes −$0.06M even though displayed odds improve from 65% to 70%. Show “Flight ready · projected company loss $60k” where the choice is made. These figures describe the reviewed balance and should change if the underlying design changes.

### Commercial life

Start with existing weather, communications and imaging service agreements. Keep established setup costs, eligibility, cadence and payment rules until the balance pass. Give each client a stable record of promises, deliveries, late work, failures, recovery offers and renewal decisions.

1. **Offer.** Show customer, payload, orbit or destination, deadline, acceptance terms, setup cost, expected result, compatible family and what would be displaced. A proposal with missing facts must be marked incomplete.
2. **Promise.** Reserve agreed capacity only after explicit acceptance. Record the requirements and terms at signing. Surface scheduling conflicts in Production and Operations without making duplicate orders.
3. **Delivery.** Settle against the signed promise. Distinguish a delay, a partial delivery and a total loss. Offer remedies only where terms allow. A late arrival never silently becomes an on-time delivery.
4. **Renewal.** Test one consequence first. Repeated on-time delivery can earn preferred renewal terms. A missed promise puts renewal at risk and offers a visible recovery path. Keep client trust distinct from public support and general reputation. Avoid stacking several penalties for one event without explaining each.

Over time, give government clients a preference for milestones, research groups for payload integrity, commercial networks for cadence and cost, and off-world operators for continuity. Defense, tourism and other specializations can use the same record if existing content warrants it. No new customer class is needed to prove the design.

### Capital and rivals

A financial forecast should make expansion, research, a second line, skilled hires and emergency reserves compete for the same available cash. Compare the wait, buy and build options using next delivery, lowest cash, capability gained and break-even assumptions. Debt must display principal, service and payoff. Standard campaigns retain a costly route back from insolvency through the established recovery rules.

For a contested first, compare our earliest defensible launch date with the current rival projection. Distinguish a forecast from a guaranteed deadline. Show what skipping a test changes, its downside and what a second-place success still earns. Preserve rivals' existing budget and momentum logic until measurement shows a specific defect. Let lost races redirect a company toward dependable services or a different frontier.

## 6. Vehicles as products

The fleet registry becomes the common home for blueprints, families, revisions, orders, hulls and retirement. A drawing, a product and a flown vehicle have different histories. Keep those distinctions visible.

| Record | Owns | Rule |
|---|---|---|
| Draft or blueprint | Editable parts and intended use | Free to experiment. Editing a draft cannot alter existing orders |
| Family | Product name, lineage, fleet results and service status | A rename or duplicate save cannot reset failures or generate novelty |
| Revision | Frozen hardware configuration and qualification evidence | Show meaningful differences and inherited credit before accepting |
| Order | Quantity, revision, reserved materials, line, cost and due date | A change requires a revised quote and explicit confirmation |
| Hull | Serial, configuration as built, condition, assigned mission, recovery and disposal | One place and one assignment at a time, including a weather hold |
| Flight | Snapshot of hardware, crew, policy, costs, events and result | Settlement updates records exactly once even after a reload |

The registry starts with name, role, in-service count, record, reliability evidence, unit cost, cumulative contribution and current status. Open the family to compare revisions and trace a problem to the actual flight. Separate development and qualification investment from recurring cost. Show whether the product has earned that investment back.

### Heritage and qualification

Build a canonical hardware comparison using component identity, stage order, engine types and counts, tank and structural configuration, boosters, mission modules, recovery and crew-critical systems. Exclude livery, family name, save slot and UI choices. Compare mission fit separately. A payload change should trigger a new feasibility check without automatically creating a new product.

- **Same configuration.** Reuse a proven revision. No second maiden bonus for saving an identical copy.
- **Minor change.** A small tank adjustment within a qualified range may retain common manufacturing experience. Show changed margins and what needs review. Determine range limits from real vehicle comparisons before tuning.
- **Major change.** A new stage, engine class or crew-critical system requires qualification of the affected hardware. Offer a derivative with named inherited evidence. Full reliability credit cannot follow a selected family across an unrelated redesign.
- **Retired.** Preserve records and ancestry. Reopening production must check parts, people and facilities again. Existing physical hulls remain accounted for.

Offer a suggested family on the first build. Preserve the one-off path. Before making registration the default, reconcile the existing 10% maiden premium with the opening quote and ensure novelty is awarded once to a qualifying configuration. Never make a cosmetic rename an economic strategy.

### One testing and evidence view

| Scope | Player label | What it can change |
|---|---|---|
| Engine | Ground-test this engine | Heritage or a detected fault and the applicable one-launch fix |
| Build | Qualify this flight | This order's test campaign, time, cost and applicable reliability effects |
| Operations | Rehearse this mission | Anomaly exposure, preparation time and cost |
| Company | Upgrade testing capability | Permanent process improvement subject to caps and applicability |
| Investigation | Inspect or redesign | Evidence about a suspected flaw and the specific affected hardware |

Preserve distinct effects. Each choice previews spending, dates, what carries over and the effective change after caps. A negligible benefit should be obvious before payment. Show residual risk. Qualification never guarantees success.

### Production and delegation

Compare available hulls, building a new one, refurbishment and buying capacity where supported. Show competing orders on the same timeline. A rush uses actual resources. Make a production run of several units inspectable down to each serial. Pause a run without losing sunk costs or manufacturing a free hull.

Routine operation is opt-in per proven family and service agreement. A standing order names the permitted revision, job, maximum spending, reserve floor, minimum odds, launch policy and last allowed date. Preview the next action and allow suspension. Initially allow only demonstrated uncrewed services. Stop on a changed design, expired terms, new fault, crew requirement, pad collision, shortfall or decision outside the mandate. Never borrow, waive a safety constraint or sacrifice a different promise without consent. Use the same validated actions as manual play. Summarize completed work and exceptions.

## 7. People, research and flight

**Personnel.** Show what the roster can actually support. A trained astronaut posted to a station is unavailable for launch. A tired director is a decision about staffing or timing. Display training completion, duty, fatigue, pay, specialties and who can cover a vacancy. Trace a bonus or cap to the relevant team. Promotions and departures should matter because people have assignments and records. Avoid an extra morale meter for every new story.

**Research.** Keep the full tree, qualifications, science and specialist options. The Basic view opens with the current bottleneck, an alternative business investment and a longer-term ambition when applicable. Preview a real affected vehicle or contract. Distinguish unlocking a capability from improving performance. A node with no current benefit should say where it becomes useful. Preserve deeper exploration, prerequisites and pinning.

**Operations.** A flight plan binds the hull, payload, destination, crew, launch opportunity, expected arrival and decision policy. Recheck availability before committing. Rollout, weather, launch, transfer, rendezvous, recovery and arrival remain distinct events. Deferred missions retain their own configuration even if the player redesigns the bench. A launch can be watched, accelerated or skipped without skipping a required judgment.

**Presentation and agency.** Keep Manual, Cautious, Nominal and Bold as explicit policies. Reduced motion, animation off, instant playback and sound preferences govern presentation only. A manual call still opens in a static panel. Separate cosmetic random draws from authoritative ones. Fixed inputs, draws and answers must preserve dates, money, outcomes, crew, history and unresolved choices across playback settings and reloads.

**Failure.** Lead with the observed event, evidence, effect on the promise and price of the next options. Keep suspicion separate from confirmed cause. Offer investigation when it can reveal information. Give the player a reason to accept risk even when perfection is unaffordable. Bring crew rescue decisions forward immediately. Archive a concise technical account for later comparison.

## 8. A twenty-hour career

These are experience targets for a full exploration-oriented campaign. They describe active play time, including planning and watching flights by choice. Exclude time away from the game. Existing simulation eras, calendars, program IDs and rival-driven frontier advances remain authoritative. Several experience bands may occur in one era or overlap. An exceptional early achievement stays earned.

| Active hours | Desired experience | Pressure and proof of progress |
|---|---|---|
| 0–1 | Found the company | Prove a vehicle, recover from setbacks and fund a follow-up |
| 1–3 | Reach orbit | Trade qualification against the cost and timing of First Satellite |
| 3–5 | Operate commercially | Deliver repeat work and decide whether to reserve a production slot for development |
| 5–7 | Carry people | Balance crew readiness, escape systems, life support and the value of delay |
| 7–10 | Race to the Moon | Choose architecture, tracking, staging and the price of beating a rival |
| 10–13 | Scale operations | Compare reuse, station customers, depots and industrial expansion |
| 13–16 | Sustain Mars operations | Qualify a route, meet a window and keep a crew or outpost supplied |
| 16–19 | Reach the outer system | Weigh long logistics chains, advanced propulsion and a distant customer |
| 19–20+ | Decide the company's legacy | Pursue a frontier ambition or review a mature enterprise and continue playing |

Difficulty should affect room for mistakes and the cost of risk. Preserve the intellectual challenge of the engineering model across settings. Use actual owner play sessions to set pace. Bot years reveal sequences, cash and availability. They cannot tell us how many hours a person enjoyed.

Distinguish **feats** from **contracts**. A more demanding flight may satisfy a lesser feat only if its recorded orbit, duration, crew, return and other required conditions actually meet it. Credit the feat once. A customer still needs the specific delivery promised. Never pay two clients for one payload by assuming two mission names are equivalent.

Keep current ambitions, including lunar, Mars, Belt, Jovian, Titan and interstellar goals. A successful launch provider should also be able to review a satisfying career without colonizing every world. Offer a voluntary retrospective on achievement or retirement, an archive and **Keep operating**. Test an operator distinction based on sustained fulfilled services and repeatable profitability before adding any new victory score.

## 9. Infrastructure and distant operations

A facility should answer “Which job can I do now?” Start with existing tracking, docking, station customers, depots, surface bases and supply mechanics. Compare three plans for a named job where available. Fly directly, purchase services or build and own the capability. Estimate total cost, delivery dates, upkeep, supply exposure and the number of uses needed to justify ownership.

- **Station.** Connect each operational module to a real constraint such as ports, power, trained crew, science or resupply. Show customer work and downtime consequences before authorizing another launch.
- **Depot.** Compare departure mass and feasible missions with and without a top-off. Include tanker cost, fuel availability, losses and a missed rendezvous. A depot is valuable when it changes a flight plan.
- **Base.** Show provisions, staff, next delivery, production, local demand and time until shortage. Separate customer income from the cost of sustaining the settlement. Keep mothballing and restart consequences explicit.
- **Interplanetary mission.** Work back from the required return or delivery. Show each burn, payload to be carried, actual margin and how a heavier return stage affects every earlier leg. Compare the existing resize, different architecture and refueling only when technically eligible. An expired window offers the next valid date and its consequences.

Prefer one complete example of infrastructure changing a difficult choice before adding another tier or destination. Long coast times should leave the player free to operate the company. Advance to the next actionable event must honor reserved commitments and interrupt for a material problem.

## 10. What the company remembers

The same registered rocket should be recognizable on the bench, in the hangar, on the pad, during separation and in its retirement record. Use close framing on the first of a class, the point of a previous failure and the return of a crew. Let repeat flights run quietly. Keep the existing themes, physical scale and trajectory integrity.

Build newspapers from settled events. First orbit deserves the company name, date, family, hull, attempt count, relevant people, actual rival position and a real new opportunity. Remove milestone codes and developer commentary. A sample headline using an illustrative vehicle name is **“Kestrel 03 reaches orbit on the company's third attempt.”** Never invent telemetry, a contract or a first. The annual review should revisit prior promises, explain material changes and let the player choose commitments for the coming year.

A career retrospective should answer which family paid for expansion, which loss changed policy, who led the first crew, which promises were kept and what the company can now do. Let the owner revisit the underlying flight, person or balance sheet.

## 11. Disposition of existing systems

| Existing systems | Direction | Delivery phase |
|---|---|---|
| Single-file build, classic scripts, save slots and export | Retain. Change internal boundaries in small tested steps | All |
| Physics, mass, trajectory, leg feasibility and life support | Retain and expose causes. Never create a second UI physics calculation | 1, 2, 7 |
| Advisor, checklist, Last Flight, alerts and next event | One recommended action and one inbox, with links to detailed evidence | 1, 2 |
| Cape, menus, tabs, settings, themes, keyboard and map | Redesign navigation and composition. Preserve access and nonvisual alternatives | 2, 6 |
| Ledger, testing quotes, financing, sponsorship and reorganization | Reconcile prices, separate forecasts and bookings, protect Standard recovery | 1, 3 |
| Contracts, services, tenders, reputation, support, reviews and rival pressure | Build client histories and capacity conflicts on existing offers and consequences | 3, 5, 6 |
| Blueprints, families, custom parts, livery, heritage and qualification | One fleet view with traceable design changes and test scope | 1, 4, 6 |
| Materials, production, orders, hangar, pads, recovery and reuse | Preserve physical inventory. Add repeat orders and bounded delegation | 4 |
| Technology, science, specialties, training, leadership and duty | Expose effects where decisions are made. Preserve full controls | 2, 5, 6 |
| Flight decisions, weather, failures, rescue, investigations and replay | Separate presentation from consequences, connect failures to specific evidence | 1, 4, 6 |
| Eras, programs, ambitions, annual goals and chronicle | Calibrate pace and build the career record | 5, 6, 7 |
| Routes, windows, tracking, docking, assembly, depots, stations, bases and local production | Show mission consequences and operating costs before further expansion | 7 |

Retire redundant presentations only after their actions and history have a reachable replacement. Defer new planets, blanket research expansion, mandatory station tiers, a replacement engine and commercial launch work. A future idea enters this effort through a concrete owner problem and a measurable outcome in the [roadmap](../../ROADMAP.md).
