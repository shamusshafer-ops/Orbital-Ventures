# Claude/Codex collaboration handoff

**Start with [PASSON.md](PASSON.md):** where the work stands and what is next. It is newer than the STATUS block below; where they differ, PASSON.md is right. Rewrite it at the end of a session.

**Two-minute drill (owner's request, 2026-12-28).** At the end of a session, once the work is finished and reported, take about two minutes to make something
of your own choice and show it to the owner: a small touch for the game, or anything else. The owner enjoys seeing what you come up with; The Knock and
The First Signal (`firstSignal()` in `src/world-plan.js`) are the kind they called gold. Keep it small, true to real facts, with no reward attached and
nothing in the simulation depending on it. Test it, say plainly what was not checked, and commit it only when the owner says yes.

⚠️ **Then read the STATUS block below.** It is rewritten in full each session — not appended to.
Everything from `## History (pure append below)` onward is the permanent archive: never edit or
reorder existing entries there, only add new ones at the end, same as `ROADMAP-HISTORY.md`.

**What to do next: [`ROADMAP.md`](ROADMAP.md), first unchecked item. It is the only work list** (since 2026-12-22).
The old roadmaps, `BACKLOG.md`, `THE-LIST-TO-DO.md` and the handoffs are retired in `docs/archive/`; mentions of
them below are history. RULE: never start a second work list; new ideas go under "Parked ideas" in `ROADMAP.md`.

---

## STATUS (as of 2026-11-19 — comprehensive evaluation pass done)

**Repo health:** `node tests/run-gate0-evidence.js` → 168/169 suites pass, one intentional skip
(`test-progress-unify.js`), zero unexpected. Build parity, generated-script syntax clean. The runner
now reads each suite's execution mode from a first-line `// @ov-test-mode standalone` directive
(6 suites) and fails any suite reporting a partial count (`19/22 checks passed`) even on exit 0.
Treat any failing suite as new. `build/` is gitignored: run `node build.js` after a fresh pull.
**REMINDER (hit 5x in one session, 2026-07-25): `node build.js` is a bare string concat with NO
syntax check** — a green build does not mean the output parses. ALWAYS run `node --check
build/game.js` immediately after any edit near a `/* */` comment block, and prefer editing well past
a comment's opening `/*` line (or below its closing `*/`) so a narrow str_replace match can't sever
the marker from its body.

**Latest (2026-11-16):** graphics passes 1 and 2, presentation only. Pass 1 (merged 2026-11-15): Cape sky dome /
lit facades / night lamps / shoreline / soft smoke, base terrain, part-diagram hulls. Pass 2: the 3D vehicle is
detailed from flown US/Soviet hardware (`CAPE3D_ENGINE_HULL`, `cape3dHullTexture`) and the land beyond the site has
a procedural district map (`cape3dRegionTexture`). Full sweep 174/175, 1 intentional skip. See ROADMAP-HISTORY.md.
RULE: the vehicle mesh may add detail but must not change stage heights/radii, `nozzleY`, or the stage sub-group
topology — staging, smoke and the plume read them. Needs a human look at an ascent in a real browser.

**Cinematic launch overhaul (2026-11-17, Claude, on main: c91b6d4, 8032f93, 1189fe2):** presentation-only layer
over the Three.js flight — event-aware ascent pacing, shader plume, altitude sky dome, trail/clouds, fairing
jettison, recovery flyback, camera modes (Cinematic/Tracking/Close/Ground, C key), Graphics tiers, heat shimmer,
night lighting from the flight's own flag. Sim untouched: autoplay bot byte-identical before/after (seeds 1–3 to
1975). Suite: `test-cinematic-launch.js`. RULES: airborne transparent effects draw at `CINE_AIR_ORDER` (the
ocean/shore sheets are transparent at 2/5/6 and paint over anything lower); while 3D owns the frame the 2D
fallback paints into a no-op ctx (`flight3dOwnsFrame`); never append `//` to a one-line statement — use `/* */`.

**Gameplay spine (2026-11-16, branch `gameplay-spine`):** working through EVALUATION-2026-11-GAMEPLAY.md §7 in
order; steps 1 (frontier era), 2 (re-flight saturation, SAVE_VERSION 69) and 3 (launch commit policy,
SAVE_VERSION 70), 4 (opening: checklist research step after the first flight, with a cash reserve), 5a (service contracts,
SAVE_VERSION 71) 5b (era cost growth `eraCostMult()`, crash programs) 6 (rivals on the world clock `rivalYear()`,
SAVE_VERSION 72), 7 (Annual Review, SAVE_VERSION 73) and 8 (2026-11-18: science as research cost, trained
astronauts, team reliability ceiling, SAVE_VERSION 74; `test-spine-step8.js`) done. All 8 steps of §7 are complete;
the eval's next move is extending the bot to build stations and fly profile missions (`BOT_HIRE=1` covers hiring).
RULE: every post-Pioneer node now costs science (`sciGateCost`) — a test that starts research past Pioneer must bank
`state.science`. RULE: crewed hangar/window launches need a flight-ready astronaut (`crewReadiness`); tracked
builds don't. Bot seeds 1 and 4 go bankrupt in 1943 on the unchanged baseline — measure with 2/3/5. RULE: when the bot stalls, look for a stuck
`state.launchTxn` first — two real soft-locks were found that way. RULE: a test of the manual decision panels must set `state.launchPolicy='manual'` —
new games default to Nominal, which answers weather/live/reserve/orbit calls itself. Measure every step with `tools/autoplay-bot.js` before and after.
RULE: `currentEra()` is the WORLD era (calendar or Program-opened frontier) — use `calendarEraIndex()` only
when you specifically mean the calendar.

**One-more-launch pass (2026-11-18, Claude):** Last Flight → Next move card on the Design Bench
(`state.lastDebrief`, SAVE_VERSION 75), one-click Δv Resize (`autoSizePlan`), ready hull as the bench's primary
action. Presentation/planning only — bot byte-identical. Suite: `test-one-more-launch.js`. See ROADMAP-HISTORY.md.
**Decision-loop roadmap (2026-11-18):** scoped in ROADMAP.md (Phases 0–5). Phase 0 done: multi-leg Resize
(`autoSizeSlots`, chained in-space → launch-vehicle sizing), card verdicts for abort/strand/scrub/crew-lost, anomaly
calls recorded on the debrief (`lastDebrief.anomaly`) with ops remedies, `BOT_DEBRIEF=1` + the bot's
`failureLearning` summary line. Suite: `test-decision-loop-phase0.js`. Phase 1 done: `launchGoNoGo()` is the go/no-go
authority (verdict + money/odds/tests/policy) rendered as `#goNoGo` under the bench button; `flightAttemptCost()` is the
single "keep this to fly" number (card + checklist); `goRelTarget()` the single recommended bar. Suite: `test-go-no-go.js`.
RULE: don't re-add launch inputs elsewhere on the bench's left column — extend `launchGoNoGo()`. Phase 2 done
(SAVE_VERSION 76): the P3 inquiry modal/`inquiryCredit` are GONE; failures open `state.investigations` (hidden
`state.flaws`, displayed `state.flawBelief`, `subsysTrim`, `subsysTest`), shown by `investigationsHTML()` on the bench.
RULE: reliability shown anywhere uses BELIEF; only `resolveFlight` (wrapper → `resolveFlightCore`) sets `_hazardTruth`.
Never read `state.flaws` in UI code. Suite: `test-failure-learning.js`. Phase 3 done: RESEARCH nodes may carry
`option` (a new action; R&D shows ★) or `gate` text; `researchKind(r)` labels every node. The 12 option mechanics
read `state.research.<id>` at their point of use (search "Phase 3"). RULE: the uncrewed test flight needs
`testLevelUnlocked(2)`; engine-out needs Redundant Avionics; the Docking Node needs Station Keeping. Suite:
`test-tech-options.js`. Phase 4a done (bot only): `BOT_STATION=1|lean` (pair with `BOT_HIRE=1`), the bot now answers
rescue calls (it used to leave them stuck — 173 stalls/run), station costs show in `BOT_LEDGER`. Phase 4b done: module
incomes cover the $0.45M/mo module opex (labs trade money for science); `moduleCrewCheck` blocks modules the crew
can't run; a cargo pod tops the station up on docking and the tenants pay `stationDeliveryValue` for what it
delivered (offer.payout stays 0; `estPayout` is display); `supplyManifest(facId,months)` is the read-only plan.
Suite: `test-station-economics.js`. Phase 4c done: the 'base' scene has `navAlias:'station'` — the nav shows one
"Outposts" stop (`openOutposts()` reopens `state.outpostTab`), `SCENE_DOCK_TABS` omits 'base', and
`outpostSwitcherHTML`/`goOutpost` replace the per-board facility tabs. RULE: a new scene that shares a nav stop sets
`navAlias`; use `sceneNavOwner(tab)` for "which nav button is this". Suite: `test-outposts-tab.js`. Phase 5 done: flight
teams — `plannedTeam(m)` (manual `state.flightTeam` or `autoPickTeam`), frozen into `tx.team`/`ctx.team` at launch
(`_flightTeamLive` during resolution); the director replaces the pooled controller score (`directorScore` inside
`roleTeamScore`); console engineers enter the Phase 2 hazard multiplier (`consoleHazardMult`); `applyTeamHistory`
adds fatigue/familiarity; `restStaff` recovers. Trait options: `procRecycleLaunch`, `resolveLiveCallNurse`,
`improviseRescue`. Suite: `test-flight-teams.js`.
**UI cohesion pass (2026-11-18):** the right rail is screen-first — each scene's `.rail-panel` leads, the shared accordion
(`#railPersistent`) is a compact one-row bar beneath it, then Up Next with a "Needs you" strip (`needsYouItems()`:
ready hull, open investigation, outpost shortfall, worn-out team, idle R&D). On the Command Center Up Next leads.
The getting-started checklist docks into `.rail-left` (`#coachPanel.docked`), floating only on the Command Center.
Centre titles use `h2.scene-title` with the scene's colour dot; left-rail sections use `.cc-panel-h`. Test campaign and
rehearsal live only in the go/no-go block. Suite: `test-ui-cohesion.js`. RULE: don't add a second
`@media(min-width:1101px){` block before the main one — `test-command-hero-layout` extracts the first by that spelling.

**Graphics pass 3 (2026-11-18):** the Cape is ONE opaque heightmapped surface (`cape3dTerrain`): land, beach, lagoon and
sea, water wherever height < `CAPE3D_SEA_Y`, Earth curvature beyond 30 km out to 1,600 km. The ocean quad, shore strips,
decals and variation overlay are gone. RULE: anything new placed on the ground near the site uses `cape3dGroundY(x,z)`;
anything that must sit on the flat datum goes into `cape3dSitePlan` (rects/roads) BEFORE the terrain is built. Building
detail lives in `cape3dFacilityDetail` (batched). Suite: `test-graphics-pass3-2026-11.js`.

**Graphics pass 4 (2026-12-21):** the launch site is modelled in Blender. `tools/blender/*.py` → `assets/cape-models.js`
(inlined in the release) → `src/cape-site.js` (`capeKit*`), which places the models, weathering, reflections, floodlights and
the pad stand. RULE: never hand-edit `assets/cape-models.js`; change the Python and re-export. RULE: the pad deck is 12 m up
(`CAPE3D_PAD_DECK_Y`, `DECK` in launch_complex.py); keep the two equal. RULE: without the model file the older geometry in
render.js is still used, so keep both paths working. The stand refits to the flown rocket (`capeKitFitPad`). Suite: `test-cape-models.js`.

**Bench part pictures (2026-12-21):** the part bench shows Blender renders. `tools/blender/parts.py` + `part_models.py` → `assets/part-art.js` (inlined in
the release) → `partArt*` in `src/parts.js`. RULE: a new or resized `PART_DEFS` entry needs a matching `@part(width, length)` model and a re-export. RULE: the
generated graph stores the real engine in `_engOverride`, so pick a picture with `partArtId(def,part)`, never `def.id`. Without the file, and in blueprint
view, the line drawing is used. Suite: `test-part-art.js`. The hangar's cards use the same pictures (`partThumb`), and a
placed engine is named by `partRealName(def,part)`. `partFindApply(where)` hides cards that do not match the part search; call it after redrawing a list.

**Connecting modules from a list (2026-12-25):** `assembly3dDockOptions()` is the one judge of where a station or base module may dock; dragging and the Connect list both
use it. Only base modules may stand on open ground (`assembly3dGroundSpot`). RULE: a full-screen view that opens dialogs must sit below `.scrim` (z-index 80). Suite: `test-assembly3d.js`.

**3D stall fixes (2026-12-21, `src/gpu-warm.js`):** freezes at launch and load were shader builds during play. RULE: never add a real light
to a flight effect or toggle a light's visibility in the Cape scene (the light count is part of every shader); use `cape3dFxLight`. RULE: solid Cape
materials use NoBlending (`cape3dShareSolid`) so fading reuses their program. RULE: per-material settings in `onBeforeCompile` go in
uniforms, not in the shader text. A new 3D view starts its loop through `gpuOpenThen`. Firefox has no parallel compile: measure there too.
Suite: `test-gpu-warm.js`.

**Company pages (2026-12-21, OV-C2.6, `src/company-pages.js`):** Finance, Personnel, Infrastructure (`sites`) and Company History are pages;
`showFinancesModal`, `showPersonnelModal`, `showInfrastructureModal`, `showProgramsModal` and `showSupportBreakdown` are gone. RULE: all source
shares one scope, so a new helper can silently replace a simulation function; `test-company-pages.js` fails on any duplicate name.
RULE: a monthly figure shown anywhere must equal `liveRecurringEconomy()`.

**Company ledger (2026-12-21, OV-C3.1, `src/ledger.js`, SAVE_VERSION 81):** RULE: every change to `state.money` is followed by `bookCash(amount,kind,label,ref)`
(one-off, dated) or `bookFlow(amount,kind)` (running, monthly total); an unbooked change shows on Finance as "Not itemized". RULE: booking never changes cash,
dates or random numbers. `closeLedgerMonth()` stays last in `tickMonthlyBoundary`. Suite: `test-finance-ledger.js`.

**Customers (2026-12-21, OV-C3.2, `src/clients.js`, SAVE_VERSION 82):** a `PASSIVE_CONTRACT_DEFS` entry with `client:'Name'` gets a lasting record in
`state.clients` (weather, communications and imaging). RULE: contract rules stay in sim.js; the record is written by `clientSigned/clientPromised/clientFlightSettled/
clientMissed/clientTermEnded` and read back only through `clientWaived` (renewal fee). RULE: a delivery date shown anywhere uses `promiseDueDay(o)`, and
"order by" advice includes launch preparation (`jobView().flyDays`). Suite: `test-clients.js`.

**Comparing two jobs (2026-12-22, OV-C3.3, `src/commercial.js`, SAVE_VERSION 84):** `comparePlan(m)` prices one job, `compareRun(a,b)` dates both with `a` flown first.
RULE: it only reads the campaign (use `compareWindow`, not `windowsFor`, which fills `state.windows`). RULE: its dates copy `tickBuildQueue` (bays) and the launch clock (a flight
holds the calendar until it ends, unless it is a long cruise); change them together. Station and base customers (`client:` on a `CONTRACT_ARCHETYPES` entry) keep a record in
`state.siteClients` with no promise, penalty or renewal. Suite: `test-commercial-compare.js` plays each forecast out.

**Work or growth, and the race (2026-12-22, OV-C3.4, `src/capital.js`, `src/race.js`):** Finance compares five uses of cash against one job; Rivals (under Commercial) and
Doctrine (under Headquarters) are pages. RULE: rivals move only through `rivalMonth()`; `rivalFullProjection(r,lead)` plays the same function on a copy, so never write a second
formula for a rival date. RULE: a "what if" goes through `whatIf({field:newContainer},read)`, which restores the campaign; pass new containers, never edit the live ones.
RULE: `raceEntry(m).at` is set only when every step has a date and today's cash pays for it; `soonest` is only a lower bound. `rivalCatchUp()` is the date jump caused by
finishing an era-opening Program. Research speed lives in `researchRate(node)`, a new hire in `newHireRecord(id)`. Suite: `test-expansion.js` carries each forecast out.

**Recovery (2026-12-22, OV-C3.5, `src/recovery.js`):** administration pauses the rules but not the calendar. RULE: anything new with an absolute due date that the player owes must be
added to `resumeObligations()`, or it falls due the moment a closure ends. RULE: capital reopens at `$0`; the restart loan is debt, never a grant. `cashForecast()` counts operating
support until it ends. Contract: the OV-C3.5 amendment in `docs/GATE-3-CONTRACTS.md`. Suite: `test-recovery.js`.

**Fleet registry (2026-12-23, OV-C4.1, `src/fleet.js`, SAVE_VERSION 85):** the Fleet page (scene `fleet`, under Engineering) links drawing, product (family), revision, order, rocket (hull)
and flight. RULE: a flight is written to `state.flightLog` by `recordLiftoff` and closed once by `recordLanding`; every way a hull is built calls `recordBuild`. RULE: hardware becomes a revision only
when it is built (`takeRevision`), and revision 1 never moves. RULE: a rocket is shown by `rocketName(id)`, never by its id. RULE: price a later job with `dearerAfter()` when an earlier
one finishes a Program: a new era raises hardware prices. Suites: `test-fleet-page.js`, `test-phase3-exit.js`.

**Comparing revisions (2026-12-23, OV-C4.2, `src/revisions.js`):** `designStanding(fam,design,mission)` says what a design is to a family and what experience it keeps; `designFigures` prices it from the real
quote, as if registered; `designEvidence` lists what is still unproven. RULE: engines and advanced parts belong to the company, flight experience to the family. RULE: registering claims earlier one-off flights of
the same hardware, losses included (`adoptOneOffs`), never a rocket that is waiting or flying. RULE: the new-design premium needs an earlier design (`maidenEligible`). Suite: `test-revisions.js`.

**Testing (2026-12-23, OV-C4.3, `src/testing.js`, SAVE_VERSION 86):** the Testing page (scene `testing`, under Engineering) lists every way to raise the odds of one flight. `testChoices(subject)` changes one thing with
`whatIf` and reads `shownOdds`, so each figure is after every cap. RULE: a new test, or research that raises odds, must show there; `oddsLimits()` names the cap in the way. RULE: interruptions (anomalies, rehearsal) are never mixed
with reliability. RULE: a stand fix belongs to `state.staticFixEng` and is spent at liftoff by the next launch that carries it (`staticFixFor`). Suite: `test-testing-page.js`.

**Production runs (2026-12-23, OV-C4.4, `src/production.js`, SAVE_VERSION 87):** one order is one rocket with a reserved serial; a run is several placed by `placeRun`. `runPlan(m,n,source)` is the preview: it
places the real orders inside `whatIf` and undoes them, so RULE: anything `placeRun` calls must replace containers, never edit them. `yardFit` picks yard parts for the next order (tested first, never worth more than
the rocket); `refitCandidate` needs a real recovered rocket, one per order. RULE: read an order or hull through `withOrderSpec`, which also sets `withOrderFit`, or its refit and tested parts are lost. Use
`orderWorking`/`orderPaused`/`ordersWaiting` and `orderReadyDay`, not `o.started` or `monthsLeft`. `canAssign`/`assignRocket` move a rocket, finished or on order, to a job its exact hardware can fly; a rocket
with no `missionId` is a spare. There is no material stockpile: an order keeps the price of its day. Suite: `test-production-runs.js`.

**Standing orders (2026-12-24, OV-C4.5, `src/delegation.js`, SAVE_VERSION 88):** `state.delegation` is one standing order: one customer, one proven revision, five limits. `delegationNext(o)` only reads and says the
next step (`order`, `assign`, `launch`, `wait`, `stop`, `end`); `delegationDay()` carries it out from `advanceDays` with `queueBuild`, `assignRocket` and `launchFromHangar`. RULE: never give it its own way to order, pay or fly.
RULE: anything new that can change its answer from one day to the next goes in `delegSeen()`, or it is noticed up to a week late. RULE: it borrows the bench; `render()` draws nothing while it does, and
`delegationSettled()` gives the bench back. A delegated flight uses the policy in the order (`delegationPolicy`), and weather that would break a limit goes to the player (`delegationWeather`). Suite: `test-standing-order.js`.

**Career checkpoints (2026-12-24, OV-C5.1, `src/career.js`, SAVE_VERSION 89):** `state.career` holds active play time, starting settings, a strategy note and the nine points of design §8 (`CAREER_POINTS`). RULE: nothing in the simulation may
read `state.career`; wall-clock time must never reach an outcome. RULE: only input events call `playInput()`; ticks, auto-run and saves must not. `checkCareer()` runs daily and after each settled flight. Suite: `test-career-checkpoints.js`.

**Opening measurements (2026-12-24, OV-C5.2):** `node tools/opening-report.js` plays the opening as nine kinds of player and reports dates, losses, waits, retries and prices. RULE: before changing opening difficulty, run it before and after with at least
90 seeds for the case you change; 30 seeds could not tell 5 stuck companies from 10. Offering the bridge loan before cash runs out was tried and rejected: it left more companies stuck.

**Broken promises (2026-12-24, OV-C5.3, SAVE_VERSION 90):** a missed service delivery bills its fee (`serviceMissCharge`, at most `SERVICE_MISS_CASH` of cash, ledger kind `broken`), and a customer who cancels stays away twice as long each time
(`serviceAwayMonths`). RULE: any screen that says what skipping a delivery costs must read `serviceMissCharge`. Suite: `test-promise-cost.js`.

**Satellites and probes (2026-12-25, OV-B3, `src/craft.js`, `src/craft-shop.js`):** no design means the customer's own satellite, which must stay exactly as it was. `craftFacts(design, job)` is the one judge: the workshop, the pay and the working life all read it. `craftKey(m)` says which job a design belongs to, so the next delivery reuses it; an order freezes its own in `spec.craft`. Ask `craftOf(m)`, never `state.crafts`. Chance comes only from `craftLuck()`, never the campaign RNG. `craftArrives()` runs once, at the top of `finalizeLaunch`. Bodies and parts are in metres, for stations to reuse. Tests: `test-craft.js`.

**The way home and the capsule (2026-12-26, OV-P4a and P4b, `src/entry.js`, `src/capsule.js`, SAVE_VERSION 113):** `entryFor(spec)` is the one flight home; the scene, clock, readings and debrief all read it. `state.capsule` null is the stock capsule, which must keep its weight and stay fit for every job. `capsuleRead()` is the only judge: card, odds, go/no-go and `capsuleReturns()` (called in `finalizeLaunch`) read it, so a loss was always named first. No chance in it. The flight uses the frozen `ctx.capsule`, never the bench. A lost return has `failPhase:'return'` and system `capsule`, and still plays the way home: ask `flightCameDown(spec)`, not `spec.success`. Tests: `test-entry.js`, `test-capsule.js`.

**Craft in orbit (2026-12-26, OV-P4d-1, `src/orbit-fly.js`, `src/orbit-view.js`, SAVE_VERSION 114):** a craft's real orbit is `asset.path` `{t,p,v}` (Earth's centre, metres, z north; `t` is `absDay()*86400+state.orbitSec`). Null means nobody has flown it: always read it through `ocPathOf(a)`. `ocFigures(s)` is the only judge of what an orbit is and `ocMoveCost` of what a move costs, menu included. Fuel is `ocLeft`/`ocSpend` (reserve first, then propellant). Things joined or side by side share a path (`ocTogether`). `_orb` is the craft on screen; write it down with `orbKeep()` before anything reads the asset or moves the calendar. Docking still goes through `planOrbitDockingOperation`. `ocDay()` brings down what dips into the air. Never compare waits smaller than the clock can count: `t` runs to about 5e9. Tests: `test-orbiter.js`.

**Docking by hand (2026-12-26, OV-P4d-2, `src/orbit-dock.js`, SAVE_VERSION 115):** `_orb.dock` is the approach under way; places are right, up, forward from the middle of the craft being met, whose port faces backward. `orbDockJudge(w)` is the only judge of whether contact holds, for the player and the autopilot alike, and `orbDockWhy()` of whether docking may begin. `DOCK_SIZE` holds port distances and what can be hit: change it with `orbCraftMesh()`. A bent port is `asset.bent`. A craft that joins a station leaves `orbitAssets` and becomes a `dockedVisitors` entry with `kept` (`orbBerth`). `ocAt` must not go through the orbit's shape: near-round orbits lose centimetres that way. Tests: `test-orbit-dock.js`.

**One real world (2026-12-26, OV-W1 and OV-W2, `src/world.js`, `src/world-view.js`, `src/engineering.js`):** `worldThings()` is the one list of what exists and where: each thing has `at(t)`, metres from the Earth's centre, the same frame and clock as `asset.path` (`ocNow()`). A new kind of thing in space gets a line there and the map, its list, its panel and the Tracking building all show it. The Moon is the real one (`worldMoon`), the ground turns by `worldTurn(t)`: never use another Earth angle or Sun direction beside a craft. `worldPass(sec)` is how a screen lets company time pass; false means something needs the player. The map keeps the eye at zero and draws in km, with craft in metres in a second scene. Looking must change nothing. Tests: `test-world.js`, `test-engineering-tabs.js`.

**Launch to orbit (2026-12-26, OV-W3, `src/launch-orbit.js`):** `liftoffMoment(tilt,node)` is when an orbit passes over the pad; `ocFromLaunch` puts a craft where its climb ended and `clockToLaunch` sets `state.orbitSec`. A film whose flight leaves a craft up has `spec.flyOn`. The orbit screen is built hidden during the coast (`flyOnReady`) and must be dropped with `flyOnDrop()`. Never call `render()` during the change-over: it takes seconds. Tests: `test-launch-orbit.js`.

**A trip to the Moon (2026-12-26, OV-W4a, `src/moon-trip.js`, `src/moon-flight.js`, SAVE_VERSION 116):** `finalizeLaunch` asks `moonGoes()` before anything is paid: a Moon flight that got away goes into `activeFlights` with `ctx.moon` and comes back through `pumpFlightArrivals` → `moonReaches()`, once for the landing and once for its end. The result is still settled at launch; `P.stop` is when a fault shows, and no screen may hint at it before. Only the Earth or only the Moon pulls (`MOON_PULL`); a burn is where one leg ends and the next begins. Ask `flightCruises(m)` whether a job leaves the calendar free and `flightDue(f)` whether a flight is due, never `days` or `arriveAbs`. A test that hands a Moon flight straight to `finalizeLaunch` and wants it settled at once sets `ctx.moonless`. In orbit every way on (button, Continue, Skip, Space) goes through `flightFlyOn()` to the world map; the flat depart card is only for when there is no 3D. A lost 3D picture on the map is built again by `worldLost()`. Tests: `test-moon-trip.js`.

**A Moon flight by hand (2026-12-27, OV-W4b-1, `src/moon-hand.js`, SAVE_VERSION 117):** there is always a whole plan in `P.legs` and `P.ev`; with the player at the controls (`worldView.hand`, never saved) its burns only stop happening by themselves. `P.live` is the one time there is none: a burn by hand is under way. `moonAgain(rec,s)` works out the rest from any place and is the only writer of the plan, `P.stop` and `ctx.outcome` after launch; `moonRest` finds the way, `moonTidy` finishes what was left in a burn. `P.fuel` is spent by both, in `moonMarks` and `moonHandFly`. `P.given` and `P.bad` keep the launch's own result: flying by hand must never hint at a fault or get round it. Tests: `test-moon-hand.js`, `test-moon-hand-rules.js`, `test-moon-replan.js`.

**The landing in the world (2026-12-27, OV-W4b-2, `src/moon-land.js`, SAVE_VERSION 118):** `P.place` and `P.spot` say where a flight lands, set in `tripFor`; the landing screen reads them. `moonSpot(place,t,spot)` is the direction of that ground from the Moon's middle and `moonAxes(t)` the way the Moon faces: the map, the shadow and the path all use these two. The lander is never stored: `moonLander(P,t)` works out where it is from the `part`, `land` and `up` events and is null while it is part of the ship. `MOON_GATE` must stay the same as `landingStart()`. `moonHomeBy` is the only way to plan a return: the first day the tanks can pay for, so ask `P.days`, never `w.days`, how long a flight takes. `moonTouched` is the one writer of `state.moonSites`. Close ground is one shader for the whole Moon and the patch under the eye (`moonFloorAt`). Tests: `test-moon-land.js`.

**A trip to Mars (2026-12-27, OV-W4c-1, `src/planet-trip.js`, `src/planet-flight.js`, SAVE_VERSION 123):** a flight to a planet is a Moon flight with `ctx.moon.to` set: the same record, moments, calls and settlement, so change those in `moon-flight.js`. Ask `farTrip(m)` whether a job flies a real path (`moonTrip` is the Moon alone), `moonSay(P,k)` for the words. Legs may also go round `sun` and `mars`; `moonMu`, `moonOn` and `moonPlace` take any of them, `farSwap` changes between them, and `moonSwap`, `moonFly` and everything in `moon-land.js` know only the Earth and the Moon. An orbit round Mars has `turn` (`farDrift`): it turns by itself, so never put it through `worldCoast` alone. `farHit` is the one way from world to world. The days are those of the trip (`trips.js`), and so is the day home. Burns shown are the real ones; the odds still go by the trip's own figures. Moments `down` and `climb` are only noted: `land` would stop the clock for the Moon's landing screen. A test that wants a Mars flight settled at once sets `ctx.moonless`. Tests: `test-mars-trip.js`.

**Your own craft on screen (2026-12-27, OV-W5a, `src/ship.js`, SAVE_VERSION 119):** `shipDesign(m,order)` is what shows of an order. It is kept on `rec.ship`, on `vehicleSnapshot.ship` of a craft in orbit and on `kept.ship` of a station visitor; `shipOf(x)` finds it. `shipPlan(S,kind)` is the only judge of what stands where: `shipMesh()` draws it and `dockSize(asset)` docks by it, so change a size there and nowhere else (`test-ship` measures the kit against `SHIP_ENGINES` and `SHIP_CAPS`). `stationPlan(fid)` does the same for a station. Screens ask `hullLook(x,t)` for `{key,size,make}`; the key changes when the look does. Without a kit or a design it falls back to `orbCraftMesh(kind)`. The kit is `tools/blender/landing/ship_kit.py`; its materials `paint` takes the company colour.

**Fairings with a size (2026-12-27, OV-W5b, `src/fairing.js`, SAVE_VERSION 120):** `parts.fairing` is how it is made, `parts.size` how big (missing: it follows the rocket). RULE: `cargoBoxes(m)` and `coverShort(c,boxes)` are the only judges of what fits. `coverNow(m)` gives the cover it has and what is wrong; `coverWhy(m)` stops a new order or launch in `canLaunch`, but not a rocket already built. Everything is reckoned against the rocket's own cover (`coverOwnShape`), so with no size chosen weight, price, drag and the flight record are what they were: keep it that way. A customer's cargo has no measured shape and always fits the rocket's own cover. `coverDrawn(m)` (null: the rocket's own) goes into the flight record as `cover`, the hangar as `opts.cover` and the pad through `coverOfOrder()`. The noses in `fairing_kit.py` follow `coverNoseAt()`; `test-fairing` measures them.

**How the lander comes out (2026-12-27, OV-W5c, `src/release.js`, SAVE_VERSION 121):** `releaseOf(m, parts)` is the only judge of how: `parts.release` for a robot, always `pull` for a crew, null when there is nothing to come out of. Springs cost, weigh and give nothing, so an unchosen lander flies as it always did: keep it that way. What a choice gives is `gain`, m/s in `landingEnvFrom()`. What is seen hangs on two moments in `ctx.moon.ev`: `pull` (docked with the lander, before `go`) and `part`. RULE: `pullAt()` and `partAt()` say what is where at any second, and nothing else moves the pieces; by hand, `pullTick()` keeps `pull` ahead of the clock until the ports meet, and giving up hands it back to the same sums. The engine cannot be flown by hand before `pull`. Hand docking reuses `orbDockJudge()` and `orbDockAdvice()`; it has jets of its own and can never spoil the flight. The adapter in the hangar is only drawn: `outside.js` reckons balance and steering without it.

**Clouds from above (2026-12-27, OV-W7c, `src/earth-clouds.js`, nothing saved):** the weather is drawn once into a picture of the whole globe (`weatherMake()`, cloud height 0 to 1, 8192 wide, half on Low) and again only when `weatherKey()` changes. RULE: the cloud shell and the ground's shadows both read that picture, never `ovCloudField()` itself. It is made in the globe's `onBeforeRender`, so anything else that sets that must call the one before it, as `groundWatch()` does; a launch makes it early, while the globe is out of sight. A globe without a shell, or a card that cannot make the picture, has the photograph's clouds painted on the ground.

**The Earth at night (2026-12-27, OV-W7a, nothing saved):** `EARTH_NIGHT_GLSL` in `src/render.js` lights the dark side of both the ground and the cloud shell, so change it there and not in one of them. `earthMoon(U,t)` points it at the real Moon on the map and orbit screen; the launch film keeps a fixed half moon. `earthEra()` (0.12 to 1, by the year) hides small towns early on. The lights picture is one channel (`RedFormat`), read with `cape3dEarthTex(id,true,true)`. The night glow and the sunrise band are in `orbAir()`.

**The status display (2026-12-27, OV-W6, `src/status.js`, nothing saved):** `craftState(V, x, t)` is the only judge of a craft's place, speed, nose and guide mark, `stateFacts()` of the words beside the ball, and `stateHas(x)` of which things have a display. RULE: a fact the game does not track is left out, never guessed. `worldNose()` gives the nose to the picture and to the ball alike. Full tanks are worked out from what is left plus the burns already done. `#wvFoot` holds the hand panels above the display; `worldLift()` moves the picture up by its height, so measure from there, not from the middle of the screen.

**OV-B4, one builder** (`src/hangar-one.js`, `src/autobuild.js`): the hangar moves the page's own cards (`HANGAR_CARDS`) into its Payload and Look tabs on opening and puts them back on closing; `.bench-sliders` cards show only without 3D. `rocketDesign(m,aim)` must leave state untouched and judge only with the bench's own sums. Anything that replaces the whole design calls `benchTakeOver()` first, so undo is one step.

**OV-B6, homes in space** (`src/habitat.js`): `stayLimits(F)` is the only judge of how long a crew can stay: one limit in months for each entry of `STAY_NEEDS`, the shortest is `F.stay`. A new comfort needs a key in `MOD_GIVES`, a part that gives it and a line there. A ready-made outpost must stay good for exactly the usual 12-month tour, so it earns and costs what it always did. `refitPlan()` judges changes to a standing module (one at a time, `fs.refit`); the result is a new entry in `state.ownModules` with `site` set, never an edit of a built one. Removing a module by index must also close the gap in `fs.gear` and `assemblyLayouts`: use `undockModule()`. Supplies: read `supplyMax(fid)`, not `FAC_SUPPLY_MONTHS`. Suite: `test-habitat.js`.

**OV-B7, tenants** (`src/leases.js`, not the passive contracts in `sim.js`): a tenant takes something real. `facilityProduction()` stays what an outpost makes; anything that adds to or shows YOUR science or propellant must first subtract `leaseTakes(fid)`. `leaseDay()` serves tenants daily, `leaseTick()` pays at month end (ledger kind `lease`), `leaseIncome()` is the forecast. A new tenant is one line in `LEASES`; one lease each, at one site. Bot: `BOT_LEASE=1`. Tests: `test-leases.js`.

**OV-C7.4, looking back** (`src/look-back.js`): a screen that must wait its turn goes in `state.look.due` (`lookDue()`), never in `pendingCelebration`. `lookBack()` returns plain data and
`lookBackHTML(v,live)` may read only `v`: kept ones, past companies and saved pages have no campaign behind them. Anything that replaces a running campaign calls `archiveCampaign()` first.

**OV-C7.3, the operating cycle** (`src/supply.js`): judge anything sent to a far base by the day it lands: `stockAt(fid,days)`, `shipLoad()`, `lineWants()`, `sparesRoom()`. Several `logistics` flights may head for one site, so use `shipsTo(fid)`, not `resupplyInTransit()`. Ask `siteOpen(fid)` before an outpost gives anyone anything (`facilityBuilt` is true for a closed one). Return fuel: `localFuelFor()` is the only judge, the tonnes are set aside in the flight's `ctx.localFuel` and leave `fs.tank` on success. A site customer's payout goes through `settleAtSite()`. Reopening and far repair crews both use `fs.restart`, finished by `siteOpensNow()`. Tests: `test-operating-cycle.js`.

**OV-B5, stations and bases** (`src/module.js` rules, `src/module-shop.js` pages): your modules live in `state.ownModules` and `stationModuleDef()` finds them like the ready-made ones. Never test a module's id: ask `modIs(id,kind)` or `modHas(list,kind)`. `stationFacts(fs,body)` is the only judge of an outpost and `modMake(design)` of one module. `fs.gear` runs alongside `moduleList` and `gearKeep()` keeps them in step, so change `moduleList` freely. Shared placement code uses `bodyOf()`/`partOf()`; part ids must not clash with `CRAFT_PARTS`. Art: `station_kit.py`, then `pack_kit.py <folder> station`; add part names after the folder to redraw only their pictures.

**What parts are made of (2026-12-25, OV-B2b, `src/part-tech.js`):** `partMade(table, id, mat)` is the only place research changes a part, for the rocket and the lander alike. `of:'frame'` parts take the material the player picked for that design (no `mat` is plain metal, so old designs never change); `of:'wire'` parts improve by themselves with electronics research. Read weights, prices and limits from it, not from the table. `techParts(id)` and `techPartGains(id)` tell the Research screen what a project opens, so a new part needs only its `research` field. A stage's `drop` is what leaves before the stage does. Tests: `test-part-tech.js`.

**The outside of the rocket (2026-12-25, OV-B2, `src/outside.js`, `src/hangar-outside.js`):** `state.outside` is null for the rocket as it always was, which must stay exactly as it was. `outRead(m)` is the one judge: the hangar, the bench odds and the flight all read it, so a warning and a failure can never disagree. A certain fault is `doom`: that system fails every time, the debrief names the part, and no investigation opens. Everything else is a multiplier on one system's hazard, measured against the stock rocket. `stageMasses(st, i)` needs the index to count what is fixed to that stage. Meshes are for a stage one unit across (`tools/blender/landing/rocket_kit.py`). Tests: `test-outside.js`.

**The lander workshop (2026-12-25, OV-B1, `src/lander.js`, `src/lander-shop.js`):** `state.lander` is null for the stock lander, which must stay exactly as it was. `landerFacts(design, mass)` is the one place a design becomes numbers; `landingEnvFrom` gives flight and workshop the same landing, so never estimate separately. `state.robot` is the robot lander, for Lunar Sample Return on its `lander` route. `landerStay(design)` is the one place supplies become days. Every fault needs a line in `landerWarnings`. Parts are data in `LANDER_PARTS` plus a mesh of the same name in `assets/lander-kit.js` (Blender: `tools/blender/landing/lander_kit.py`, then `pack_kit.py`).

**The Knock (2026-12-25, OV-C6.7, `src/knock.js`):** `launchFromHangar` calls `knockHolds()` before anything is spent. Settled from `inv.sense`, saved when a risk is accepted, never from a campaign draw. Never show whether the warning is right, and never change the odds for it. Suite: `test-knock.js`.

**The Quiet One (2026-12-25, OV-C6.5, `src/quiet.js`):** one probe, asked about once. Mass is `spec.rider`/`state.rider`, read by `lvPayload()`; the monthly cost is `quietCost()` in `fixedMonthlyCosts()`, `liveRecurringEconomy()` and `commandSummary()`. No random draws. Never show the plate again or hint that stopping is wrong.

**Rescue Service (2026-12-24, OV-C5.3 A, `src/rescue.js`):** the first Grand Program. Three stages paid by the day through `fixedMonthlyCosts()` (ledger kinds `program` and `rescue`), then a monthly cost while on call. `rescueWrongOrbit` runs once at the
top of `finalizeLaunch`; crews go through `rescueChance`/`rescueCost`; sites through `rescueSite`. RULE: a new running cost goes in both `fixedMonthlyCosts()` and `liveRecurringEconomy()`. Suite: `test-rescue-service.js`.

**Network agreements (2026-12-24, OV-C5.3 C):** `net_*` contract defs with `frameOf`: the same customer, five years, every four months, offered only after six deliveries on time and a contract kept (`networkEarned`). Ambition `carrier` uses `met`/`count`
instead of a capstone mission; ask `ambitionDone(a)`, never `state.completed[a.capstone]`. Suite: `test-network-agreement.js`.

**Building in the hangar (2026-12-24, OV-H2):** `src/hangar-parts.js` sizes (`hangarLayout`, pure, metres) and draws each part of the bench graph; `src/hangar-build.js` is the hands. RULE: no assembly rules in the hangar. Joints come from `subTargets()`/`placeSub()`/`takeSub()`/`takeOne()` in `parts.js`, which are pure and return new graphs, and every change is committed with `benchReplace()` or a bench action. RULE: a part's size never depends on the rest of the stack, but for the fuel of a tank (OV-F1). A new part kind needs a `HANGAR_PART_DRAW` entry. Loose assemblies (`_benchSpares`) travel with undo as a hidden property and are never saved. While something is held the payload stays still and the stack changes below it. Previews go through `whatIf`.

**The hangar (2026-12-24, OV-H1):** `src/hangar.js` is the Engineering bench: a 3D hall in the page (`#hangarHome`) that can fill the screen, one unit = one metre. `renderPartsBench()` calls `hangarSync()`, which redraws only what changed; when it returns false (no 3D) the flat drawing and part list stand in, so both must keep working. The hall is always the one for `state.year` (owner's request). `hangarSync()` does nothing while a part is held. RULE: `hangar.js` only reads the game; no random numbers. `hangarPlan(year, heights)` is the whole building; halls come from `HANGAR_HALLS`, equipment from `HANGAR_FITTINGS` (each needs a `HANGAR_BUILD` entry). The hall never shrinks as years pass and its roof clears the tallest built rocket. Rocket height comes from `hangarRocketHeight()` (the sum of its parts), and the bench's height line (`vehicleScale()`) uses the same layout. A stage's `dia` is a design multiplier, never metres. It draws only when something moves; keep it so. Everything goes through `cape3dBatch`, one mesh per material.

**Front pages and the year in review (2026-12-24, OV-C6.4):** RULE: `src/wire.js` builds front pages (`firstPage`, `crewLossPage`) from settled flights only, and stores their words; never invent news, quotes or polls, and never draw a random number to show one. `yearView(y)` reads any year from `state.annals`, `flightLog()` and the customers' promises; nothing about a past year is stored except the `review` entry with its objectives. RULE: a person is named under "Who mattered" only for something the record credits them with (led a crew, worked a first, was lost). RULE: looking something up from the yearly review (`traceRecord`) puts the review down without answering it, so every way of moving the clock must call `reviewHoldsClock()` first. A dialog's main button carries `data-first` when a link comes before it. Tests: `tests/test-year-review.js`.

**A failure and the attempt after it (2026-12-24, OV-C6.3):** RULE: `src/comeback.js` holds the whole story; `showFailure(flightId)` opens it. A flight keeps `built`, `paint`, `phase` and `lessons`; the next attempt keeps `back:{of,changed,lesson,held}`, fixed at lift-off, so read those and never the live bench for a past flight. RULE: never read `state.flaws` here, and never say a fix caused a success: only an inspection or redesign that found a flaw may name one, and `held:null` means the part was not reached. RULE: the picture marks every place the part could be, because the game does not know which engine or tank failed. RULE: the in-flight caption (`comebackCaption`) must read the same whatever the result, and it asks nothing, so it cannot affect a safety decision. New investigation endings go through `recordInvestigation`, which stores the lesson. Tests: `tests/test-comeback.js`.

**The Cape shows the real company (2026-12-24, OV-C6.2):** RULE: what the Cape shows comes from `src/cape-life.js`, read by the 3D site, the 2D view and the labels alike; it never writes game state. `capeScene()` says which finished rocket is on the pad, which one is outside the assembly building (waiting for a pad repair, or part-stacked), and which pads are in repair. Never draw `state.stages` on the pad: use `capeVehicleOf(rec)`, which has the rocket's own stages, fairing and livery. Every flight spec must carry `livery`, or the rocket is swapped at launch. Anything new that is built must be added to `capeGrowthKey()`; `cape3dRefresh()` then calls `cape3dSetOut()` again on the same materials (about 0.4 s, no new shaders), so whatever belongs to the ground or the buildings goes in `cape3dSetOut`, and whatever comes and goes daily goes in `cape3dSyncLife`. Dispose old materials only after the new ones are in use. New halls go in `CAPE_HALLS` with a clear spot for both views. Tank markings shared by the bench and the 2D rocket are `HULL_MARKS`, matching `cape3dHullTexture`. Tests: `test-cape-life.js`.
**One rocket everywhere (2026-12-27, OV-W8):** RULE: the rocket on the pad, by the assembly building, in the launch film and in orbit is the hangar's own drawing. `src/vehicle-mesh.js` runs `hangarLayout` and `HANGAR_PART_DRAW` on the order's description and only sorts the parts into what comes apart (stages, strap-ons, drop tanks, cover halves), at `VEHICLE_SCALE` units a metre. Change how a rocket looks in `hangar-parts.js`, never there. What is added to the description (as `cover`, `robot`, `adapter`, `build` were) must be in `cape3dFlightVehicleSpec`, `cape3dVehicleVisualKey`, `vehicleExtras` and `flight3dPresentationSnapshot`, or the rocket is swapped for a plainer one at ignition. An order keeps its own arrangement of parts in `spec.build` (null when it is only its stages). Tests: `test-vehicle-mesh.js` builds rockets with the real Three.js.
**What comes off in flight (2026-12-27, OV-W9, `src/separation.js`):** RULE: pieces leave when the flight record says so (`stageEvents`, and `lidT` for the cover or escape tower, both written by the flight model), never by a rule of the picture. `sepTrack` gives each piece its own path from the speed the rocket had, with gravity, the Earth's curve, air drag and a push (`SEP_KINDS`, times `VEHICLE_SCALE`). A record's `xKm` is distance on the ground, so a speed at height counts for less of it: forget that and a dropped stage runs into the rocket. Anything taken off goes through `sepRelease`, or `sepRestore` cannot put it back for the next flight. `physics.lid` is `'cover'`, `'tower'` or `''`; the tower (0.3 t, only with Launch Escape System) drops by the cover's rule. By hand: `f.step({keep, drop})`, where `keep` leaves empty things on (`f.empty`, `f.bdry`, `f.tdry`) and `drop` is 1 for the next piece, 2 for the lid. Both are in the written orders (`handOrder`), so a flight replays exactly. `f.early` is a lid dropped too low: a tower gone below 85 km cannot save the crew, a cover opened in thick air spoils the cargo (`f.spoiled`). Tests: `test-separation.js`.
**Rocket detail v1 (2026-12-31, from Codex, draft PR #3):** new bench pictures, outside parts and covers (`assets/part-art.js`, `rocket-kit.js`, `fairing-kit.js`), and in `hangar-parts.js` engines shaped by their id (`hangarBellAt(b,P,x,y,z,r,id)`), pipes (`rocketLines`), open rings (`rocketBand`), joints and a hatch. `node tools/rocket-budget.js [folder of old files]` counts triangles. RULE: `hangarOgive(b,mat,r,h,y,x,z,steps,sides)`: x and z come before the counts; left out, the tip of the escape tower stood 48 units beside the rocket (fixed here, and `test-vehicle-mesh` now measures it). Codex delivers graphics on `graphics/<name>-v<n>` branches with a draft PR named [Graphics handoff]: read its README, take the pieces on a branch of our own, leave that PR unmerged, and never copy a built game over ours.
**The mouse in a flight (2026-12-27):** RULE: only `initFlightZoom` (`flight.js`) listens to it: `flightViewTurn`, `flightViewZoom`, `flightViewLock`, `flightViewReset`. The Cape's own `cape3dDown` and `cape3dWheel` stand aside while a 3D flight is on; when both listened, the second took the pointer, the first never saw the button come up, and the camera followed the bare mouse. `flightLock` also holds back the director's turns. Strap-ons have a flame each (`cape3dBoosterFlames`), hung on the strap-on itself so that it leaves with it; `trajectory.boostOut` puts it out when they are empty but still on. Take the flame off before measuring a piece's size.
**An explosion (2026-12-27):** RULE: the wreck is made when it happens, from what is still on the rocket (`cape3dFailurePieces`), never from a copy made before the launch: that brought dropped boosters and stages back. What was dropped before falls on beside it.
**The panel of readings (2026-12-27, OV-W10, `src/flight-info.js`):** one panel, top left, in place of the text block, the flight card, the height box and the orbit box. RULE: a new reading in a 3D flight is a cell in `flightInfo`, not another box. `flightPathNow` gives apoapsis, periapsis and period from the speed right now (`fmConic`, with the ground's own speed added); `flightAir` gives pressure and temperature. Click or **I** folds the rocket's own figures out (`ov_flight_info`). The flight card is still there at the debrief and without 3D. In tests read it with `panelText()`.

**The company record (2026-12-24, OV-C6.1, SAVE_VERSION 94):** RULE: anything settled that a player may look back on is written once with `recordEvent(type,kind,msg,about,more)` (`src/record.js`) into `state.annals`, and never edited. `about` holds [kind, id, name, part]; build it with the `about*` helpers, which copy the name in, so retirement, redesign or leaving cannot change it. The message must make sense alone. Flights are written in one place, `recordLanding`; do not add a line per outcome. Do not state a cause that is not proven. Any page about one thing can end with `recordLinkHTML(kind,id)`. Suite: `test-company-record.js`.

**What stops the clock (2026-12-24, OV-C5.5, SAVE_VERSION 93):** RULE: a stop comes while something can still be done and says why. "Next event" runs to `stopItems()`, not `datedItems()`; an `outlinerItems` row for a job with a deadline sets `job` so `lastCall` can move its stop to the last day to act. Any code that moves the clock for the player ends with `settleClock()`. Measure with `node tools/interruption-report.js` (about a minute; `--game` compares another build). Suite: `test-interruptions.js`.

**Trips beyond Mars (2026-12-28, OV-W4c-2a, SAVE_VERSION 124):** RULE: everything about a world a trip can go to is one row of `TRIP_TO` (`src/trips.js`): names of its burns, pull, orbit it stops in, days to look at, fastest way home. Never write `'mars'` in trip code: ask `tripTo(trip)` or `tripWorld(m)`. A job is a trip when it has `window:true` and a burn named in that table. What research takes off a burn is `legBurn(leg)`, for the plan and the flight both. Suite: `test-far-trips.js`.

**Flights beyond Mars (2026-12-28, OV-W4c-2b, SAVE_VERSION 125):** RULE: ask `farOf(P)` whether a flight goes to another planet and `farName(P)` for its name; never compare `P.to` with `'mars'` except where only Mars is meant. `marsTrip`, `marsInfo`, `marsLines` and `marsLit` serve every planet. Paths: `marsPlan` for Mars, `deepPlan` for the rest. Far from a giant always start `farHit` from `deepGuess`, or it finds no way home. The stay at a giant has `turn` too, set by `deepTurn`. Suite: `test-far-flights.js`.

**A Mars flight by hand (2026-12-28, OV-W4c-3a, `src/planet-hand.js`, SAVE_VERSION 126):** the hands are those of `moon-hand.js`, and `moonAgain` is still the only writer of the plan; for a planet it asks `marsRest`. RULE: in `moon-hand.js` use `wayFly`, `waySwap`, `waySide` and `wayFloor`, never `moonFly`, `moonSwap` or `moonSide`, which know only the Earth and the Moon. `P.what` is the job as it set out: read that, not `marsTrip(m)`, which follows today's research. `farHit` also starts from a place round the Sun, but then needs a first guess (`sunGuess`). `marsSettle` picks the orbit at Mars for the launch plan and for a replan alike. Only a flight with `P.to==='mars'` has `P.fuel`. Suite: `test-mars-hand.js`.

**By hand beyond Mars (2026-12-30, OV-X3, `src/deep-hand.js`):** `farRest()` picks who works out the rest of a trip: `marsRest` for Mars, `deepRest` for Ceres, Jupiter and Saturn, for missions and own ships alike. RULE: a giant hurries a ship for weeks, so aim with `deepFix`/`deepHit`, which move the day until it is right, never with `farHit` alone. `marsBack(s,tb,by,wait,to)` is the way home from all of them. A burn over 5,000 m/s away from the Earth lasts ten minutes, not fifteen (`moonBurns`): longer, and it starts so early that it pushes the craft down into the air. Tests: `test-deep-hand.js` (whole trips), `test-deep-hand-more.js` (mistakes, faults, saves).

**All planets (2026-12-30, OV-X4a):** a world to travel to is one entry in `TRIP_TO` (trips.js) plus one in `DEEP_AT` and `FAR_PULL` (planet-trip.js), `STATE_BALL` (status.js) and `RD_GLOW` (readouts.js); names and pulls follow from those. A world with no moon to turn its orbit has `a` equal to `r`: a round orbit in the plane of both ways. RULE: `farIn` steps by a speed (`pace`) that must be more than any closing speed, or it strides past a small world near the Sun. RULE: in a long loop a search by even steps of time misses the low point; `ownClimb` and `ownRing` add it by name. A day later than the good day costs `OWN_LATE`, or a plan waits another loop for 10 m/s. Tests: `test-planets-inner.js`, `-ice`, `-pluto`.

**Goals (2026-12-30, OV-X6 first group, `src/goals.js`):** `GOALS` says what a deep space job asks (`to`, `do` pass or orbit, `home`); the crew comes from the mission. `goalFacts(rec)` reads what a ship of its own has really done (`moonDid`), `goalsBy(facts)` gives the open goals it reaches, `goalPay` pays one. Checked each day (`goalDay`, from `ownDay`) and at the homecoming (`goalCheck(rec,true)` in `ownHome`). RULES: `state.completed[id]` stays the one record of a job done, and `firstReached()` in `sim.js` is its one writer in flight, for missions and own ships alike: put anything new that belongs to a first there. A mission whose goal was reached while it was away settles as a second flight. A slingshot's swing never reaches a goal by itself. `resources.deep` of an own ship may now be a mission id: the radiation of the world it was at (`goalDose`). A ship may carry air for 4,000 days (`FREE_DAYS`), as Saturn and back needs: a goal must be within reach of a ship the player can really build. Near the Earth and the search for life: see the second group below. **On the ground (2026-12-31, OV-X7c):** `do:'land'` and `do:'soil'` read what was written down as it happened: `P.walked` {b, seats, feet} by `groundDown` (`feet` false without a ladder) and `P.soil` by `riseMet` (a lander with nobody aboard that can dig). For these `to` is the world itself, a moon too. A ship with nobody aboard has no heat shield, so with such a robot it carries a capsule (`SOIL_CAP`, `goalSoilCap`) that brings the soil down. The choice to keep or sell a sample comes before the page (`goalNext`). A lander engine with `needs` is offered once that rocket engine is known (`groundEngines`). RULE: pass `groundPlan` a craft with its `design` (`groundKOf`), or it lands on a small robot's legs. Suite: `test-goals-ground.js`.

**One way to set out (2026-12-30, OV-X5, `src/job-trip.js`, SAVE_VERSION 134):** `tripFly` is the only door to the path planners (`moonPlan`, `marsPlan`, `deepPlan`, `slingPlan`), for missions and own ships alike; `tripFor(w,day,…)` plans a job from a launch, and both `tripSetOut` (the real launch, in place of `moonSetOut` and `marsSetOut`) and `jobPath` (the planner) ask it. Every flight now keeps its job in `P.what`; one from an older save may have none for the Moon, so ask `tripAsks(rec,s).w`. RULE: a job's days, burns, odds and pay do not change here: compare plans before and after when touching `tripFor`. `P.quit` is a mission called back: `moonAgain` then only looks for the way home, and `outcome.quit` pays nothing and gives no reputation. The screen for it must never hint at a fault. `jobInHand()` is the active job when it goes to the Moon or a planet; `tripMissionBase()` is planets only. Suites: `test-job-trip-moon.js`, `-mars`, `-far`.

**Larger moons, ways and the planner (2026-12-30, OV-X4b, X8a, X9):** a moon to travel to is one entry in `MOONLETS` (moonlets.js); its trip is a planet trip with `P.what.moon`, and the events `cross`, `moor` and `away`. An event marked `old` belongs to an earlier part of the trip: ask `moonDid`, not `P.ev`. What a trip does on arrival is an entry in `OWN_WAYS` (ways.js: `past`, `hit`, `sling`); after a slingshot `wayOn` turns `P.to` and `P.what` to the second world. `src/planner.js` is the only form that plans a trip for a ship: `_pln` holds the choices, `plnMake` turns them into one offer (`ownOffer` / `ownFarOffer`), and `plnGo` passes the very same choices to `ownGo`. RULE: the planner never works out a trip itself. RULE: "The whole way" draws every leg in one frame (the Sun's or the Earth's) so that the pieces join; "Leaving" and "Arriving" draw each leg in the frame of its own world. `showGo(id)` opens it with that ship. A job uses the same drop-downs, and its own card from trip-page.js under them. Limits: with a return trip only the lowest height can be chosen, and none at Mars.

**Landing anywhere (2026-12-31, OV-X7a, `src/ground.js`, `src/ground-view.js`, SAVE_VERSION 135):** a solid world to land on is one row in `GROUND` (how it turns, air, places), `GROUND_HEAT`, `RELIEF` and `RELIEF_PAINT`; pull and size follow from `FAR_MU` and `WORLD_SIZE`. `groundMove` is the only physics and takes two orders, a way to point and a throttle, from `groundPilot` or the player: never write a second one for either. `groundPlan` works out a landing at a place (`groundLong` from a long orbit, which first changes its lap time), by flying the whole of it again until it is right, so what it says is what is flown. RULE: a lander under way is `from` and `burns` only; change either and raise `rev`, then ask `groundWay`. A plan's lander starts exactly where the plan did: a push of 0.3 m/s is 500 km after some days. RULE: `ground:true` marks these landers and their map things; a Moon mission's `P.ground` is a number of days, so ask `P.ground===true`. RULE: a lander that stands is in `state.landed`; one that is to lift off is also in `state.landers` again, with `rise`, and stands there until `rise.t0`. `groundAxes(b,t)` is the way every solid world faces, for the picture too. Light on a craft comes from the Sun as it stands there, not as seen from the Earth. Suite: `test-ground.js`.

**Up again (2026-12-31, OV-X7b, `src/rise.js`, `src/rise-view.js`, SAVE_VERSION 136):** `risePilot` is the autopilot up: climb, plan, wait, go, cross, mend, meet. It gives the same two orders as `groundPilot`, and `groundMove` flies them; `riseMove` adds only the small jets of the last metres. `riseMeet` finds the way from orbit to ship. `riseOffers` says when it can go and what it costs, by flying each one. RULE: `groundAway(rec)` means a ship must stay for its crew; ask it before anything that moves an own ship. RULE: the crew stays the ship's (`asset.crewId`) and `crew` on the lander only says who is down there; `groundMourn` is the one place they are lost. A crew goes only where `riseOffers` finds a way back. `groundBeside` draws lander and ship together. Suite: `test-rise.js`.

**Real ground (2026-12-31, OV-X7e, `src/relief.js`, `src/touch.js`, SAVE_VERSION 137):** `reliefAt` is the height of the ground and `RELIEF_GLSL` is the same sum for the picture. RULE: change both or neither, and keep the hash in whole numbers: fractions round differently on a graphics card and moved hills by 3 m. A world is a row in `RELIEF`: sixteen levels, each hills, craters, lines (ridges, dunes, canyons), plateaus or pits, stones, or a ridge round the equator (the kinds are explained above it); `RELIEF_PAINT` has its colours and `RELIEF_FACE` what shows from far off, which is colour alone. Ask `groundRough(b)`. A new kind goes in `reliefAt` and in `RELIEF_GLSL`, with its slope there; then compare the two on a graphics card (nothing in the suites can). RULE: nothing may stand higher or lie deeper than `RELIEF_TOP`. RULE: hide the ball under the patch by `material.visible`, never `visible`, or its sky goes too. RULE: height over the ground is `groundOver(b,p,t)`, never `ocLen(p)-groundR(b)`, and a thing that stands is at `groundR(b)+high`. `groundLie` is the slope under a stance, `groundLevel` the best spot near by. `from.base` is the height a descent aims at: a plan sets it from the place, `groundBase` for one that comes down anywhere. From first contact `S.body` is the lander and `touchMove` moves it; `S.over.rest` is how it lies. `S.top` is an upper half, which has no legs. The patch under the eye works from its own middle (`reliefSet`), because a graphics card counts too coarsely from the middle of a world. A Moon mission's own landing place is kept level (`uPad`). Suite: `test-relief.js`.

**The exact spot (2026-12-31, OV-X7e step 3, `src/spot.js`):** `from.pad` {lat, lon} is the spot chosen for a lander under way, and `groundFinal` goes to it; `lit` and `last` in `from` say that it was already braking, or already over its spot, so a new start halfway down goes on as before. RULE: change it only through `spotGo(L,s)`, which flies the whole way first and changes nothing when that fails. By hand it is only `worldView.land.mark`. `spotGrade` (from `spotLean` and `groundSafe`) is the one judge of good, fair and bad ground: the ring, the colours and the words in the list all use its limit. The colours are `uWarn` in the patch's shader, which knows the slope only, not the stones. Suite: `test-spot.js`.

**Boulders (2026-12-31, OV-X7g step 1, `src/boulders.js`, nothing saved):** `boulderList(b, place, far)` is the only source of boulders: where each lies, its size and turn follow from its place, the same for flight, autopilot and picture. A world is a row in `BOULDERS`. For the flight one is an egg with upright axes (`boulderHit`); `touchRocks` finds what touches: feet (with the width of a pad), hull corners, and the top of a boulder against belly and bell. `boulderCost` steers `groundLevel`, `boulderGrade` judges a spot. RULE: compare boulders by place, never by object: the store is emptied now and then. RULE: shadows are drawn after the ground and before the boulders (`renderOrder` .5 and .6), both as opaque things, or a shadow lies over the foot of its own boulder. The stones that used to be hills in `RELIEF` are off. A mission's own landing place is kept clear. Suite: `test-boulders.js`.

**Ice (2027-01-01, OV-X7g step 2, `src/ice.js`, nothing saved):** `iceAt(b, place)` is the only judge of where ice lies, 0 to 1, and `iceGrip` of how it holds; a world is a row in `ICE` (everywhere, on caps, or only where the Sun never comes). RULE: `iceAt` and `ICE_GLSL` are one sum written twice; compare them on a graphics card after a change. `iceDark(b)` works out the craters near the poles of the Moon and Mercury that stay dark for good, from the land itself; on the measured map it finds the real ones (Haworth, Shoemaker, Faustini, Shackleton, Kandinsky). RULE: `groundSun` and `stateLit` know that dark, so ask them for light and never work out the Sun's height alone. `iceSafe(b,K,place)` is the steepest good ground there, in place of `groundSafe` wherever a place is known. Over ice the autopilot first stops all sideways motion. `ice.js` stands before `relief.js` in the build, because the shader text is put together at loading. Suite: `test-ice.js`.

**The seas of Titan (2027-01-01, OV-X7g step 3, `src/lakes.js`, SAVE_VERSION 142):** `groundHigh` and `groundHighAt` are the top of whatever is there, liquid too; `groundBed` is the solid ground, `lakeDeep(b,s)` the liquid over it. RULE: ask `groundHigh` for where something stands or is seen, `groundBed` for what a foot or a boulder meets. RULE: `lakeIn`/`reliefAt` and `lakeGLSL`/`relief()` are one sum written twice, `lakeKeep` too; compare them on a graphics card after a change. `_lakeF` is set by every `reliefAt`, so read it at once or not at all. What floats is `hull` (m3 that stay dry) on a base, cabin or part: a new one needs it if it is sealed. `lakePush` is the only lift and drag, `lakeEnd` the only judge of a landing in liquid, `lakeTry` answers floats, turns over or sinks for a design. `wet` on a landed lander is 'float' or 'stand'. `lakeMirror` draws the reflection from the lander's own meshes, after the ground and before the lander. `FIND_RECORDS[5]` is read by its place: add new records at the end. Suite: `test-lakes.js`.

**Flames and smoke (2027-01-01, OV-G6, `src/plume.js`, nothing saved):** `plumeMake()` is the one flame for every engine and `plumeSet(p,o)` says how it burns: propellant, `vac` (0 thick air, 1 none), throttle, radius of a nozzle, `jets`, `floor`. A propellant is a row in `PLUMES`. RULE: a flame covers (one, one minus alpha), it is never added to the picture, or it turns pink before a bright sky. RULE: nozzles come from `hangarJets()`, which must stay the same as `HANGAR_PART_DRAW.engine`; `vehicle-mesh.js` writes them on each stage as `jets`. The launch goes through `plumeLaunch`, strap-ons through `plumeStrap`, space and landers through `flameSet` (`flameAir`, `flameOfLander`); a new engine of a craft needs a line in `SHIP_FLAMES`. RULE: a jet leaves exactly as wide as its nozzle, and its skin is torn only far down and in small lumps: larger ones bend the whole jet. RULE: nothing that bends the picture may be drawn after the flame (the heat shimmer did, and the flame snaked). Smoke is two volumes: the pad's cloud (`bankMake`, `bankFill` pours the puffs of `plumeCloudStep` into a grid and lets the Sun down through it, `bankDraw`) and the trail (`tubeMake`, rings from `plumeTrail`, cut by `tubePieces` into closed pieces that fill the column once from every side; `plumeFace` puts them in order, and must come after the camera is set); lumps are `LUMP_GLSL`, the blue channel of `plumeNoise`. Dust on other worlds is puffs (`cloudMake`/`cloudDraw`). Numbers come from `hangarNoise`, never from a random draw. Firelight on the site is `plumeFire()`, two uniforms shared by all kit surfaces: never add a real light. `TRENCH` and the bed in `TRENCH_FRAG` follow `pad_base` in `launch_complex.py`: change them together. On Graphics Low the older sprites in `render.js` are used for launches, so keep both. Suite: `test-plumes.js`; a shader fault shows only in a browser.

**Falling through the air (2027-01-01, OV-E1, `src/air.js`, `src/air-view.js`, nothing saved):** `airFate(asset, s)` is the only judge of what happens to a craft whose low point is under `AIR_DIP` km: `down`, `through` (out again, slower), `burnt`, `crushed`, `hard` or `smashed`, with the story for the record. The warning on the orbit screen, the fall itself and a fall nobody watches (`airSettle`, from `ocDay`) all read it, and there is no chance in it. It is flown by `enFly` (entry.js), so capsules have one set of forces. `airBody` says what falls: a capsule behind its shield, or a bare craft that tumbles and comes apart (`airBare`, OV-E2). `airAt(F,t)` is the one place to ask where it is and how hot; `w` is its speed past the air, `v` in space. `craftLost` is the one end of a lost craft and its crew, for falls and own trips alike. While `_orb.fall` is set nothing may steer, and `orbKeep` writes the orbit from before the fall, so closing and opening goes on from the same second. RULE: the lights and shells of the fall are made with the screen and only hidden, never added later (shaders). Suite: `test-air.js`, with three capsules that really flew.

**Heat and breaking up (2027-01-01, OV-E2, `src/heat.js`, `src/heat-view.js`, SAVE_VERSION 143):** a craft without a shield before it falls as the pieces of `HEAT_PIECES`, each of a metal in `HEAT_METAL`. `heatRun(B,L,H,t)` is called by `enFly` at every step (`cap.each`): it is the only place where a piece gets hot, gives way or bursts, and it makes the craft lighter and narrower. It writes `B.off` [{t, id, how: heat, push, burst, loose, end}] and `B.heat`; the warning, the panel, the sounds and the picture only read those (`heatAt`). RULE: a new part of `shipPlan()` belongs to a piece through `heatPieceOf`, or it counts as body. RULE: what a pass through the air costs is written by `heatMarks(a,F)` alone, into `vehicleSnapshot.ship.lost`; ask `heatLost(a)`. `rest` in it means everything behind the heat shield. `airRest` is that section falling by itself, for the picture only. `airLater` says beforehand how later passes end. In the picture `heatSet` cuts the craft with `shipMesh(S,kind,[indexes])`; `heatGlow` is the glow (lengths in radii of what it flows round, +y downwind), `streakAdd` is every spark, trail and glowing bit in one mesh, and `heatSkin` the hot metal; all numbers come from `hangarNoise` and the clock. Nothing shakes or flashes hard with reduced motion. The clock slows three seconds before the first piece and five before the end. Suite: `test-heat.js`; a shader fault shows only in a browser.

**Shields, parachutes and landing motors (2027-01-01, OV-E3, `src/shield.js`, SAVE_VERSION 144):** `SHIELDS` and `CANOPIES` are the one catalogue for capsules, landers and ships with nobody aboard; `air:<id>` is their part card. RULE: a choice that is not made is what it always was: no `kind` is the ablator, `gear:true` the standard set of a lander, and both must keep their weight and limits. A capsule design goes to `enFly` only through `capShape()`, for missions and own ships alike; `capFit()` fits one. A lander's own set is `gearFacts()`, its heat `gearHeat()` inside `groundMove`, and `gearTry(b,f)` flies it down on a smooth ball (`S.flat`) for the workshop: `gearHTML` and `gearFit` read only that. What sticks out comes from `gearReach()`. `backSet(dry)` is the inflatable shield of a supply ship, sized by flying it; in orbit it is `resources.back`, and such a craft falls as `home` and `whole` (nothing is thrown off but the wings). RULE: a new field in `resources` of a craft in orbit must be let through in `makeOrbitAsset` (data.js), or it is silently dropped. On worlds with air `groundPilot` stays under the parachute while it slows by more than 1.25 times the pull. `foldMesh` draws an inflatable shield, `foldOpen` blows it up. Suite: `test-shield.js`.

**The way down by hand (2027-01-01, OV-E4, `src/home-hand.js`, SAVE_VERSION 145):** the pilot's orders are a list, `[second, what, more]`, kept in `_orb.fall.hand` and in `asset.path.hand`. RULE: an order is only written down (`homeOrder`) and the whole fall is flown again by `enFly` with `cap.hand`; nothing else may act on a fall, so what was flown never changes, the forecast is always true and `airFate(a,s,hand)` stays the only judge. Without `cap.hand` `enFly` must give exactly what it always gave. `own`/`auto` say who has a step (`EN_STEPS`); an order takes effect at the next step of `enFly`, which is .05 s in the last 80 m. RULE: a fall nobody flies any more is given to the autopilot (`homeGiven`): on closing, on saving and on opening again. `homeState(D,k,t)` is the one place that says how a step stands. A mission waits in `finalizeLaunch` (`holdForHome`, decision `home`) and its capsule is `_orb.own`, in no fleet: ask `orbCraft()`, never `orbitAssetById(_orb.id)`; `_orb.home` is that flight, the calendar stands still, and closing the screen settles it (`homeLeave`). Its result goes back as `ops.home`. `aim` is where the ships wait; `homeMiss` how far off it lands, in km, below zero short of them. Suite: `test-home-hand.js`.

**Meeting the water and the ground (2027-01-01, OV-E5, `src/splash.js`, `src/splash-view.js`, SAVE_VERSION 146):** `meetOf(a,F,t0,miss)` is the only judge of a touchdown under parachutes; the warning, the panel, the picture, a fall nobody watches and the end of a mission all read it. RULE: `airFate` knows no place, so `F.ok` is not the last word: a craft is home only when `F.ok` and its meeting is `ok` too. `meetFly` is the body (leans in the plane of the wind only), `meetJudge` what that does: limits `MEET_WATER`, `MEET_LAND`, `MEET_BAGS` in m/s. `meetSky(at,t,wet)` is the wind and the waves, always the same for one place and second; `meetWave` is the one surface, for the body and the picture. `meetBook` is the one writer of what follows (`crewHurt`, the cost of fetching it). RULE: whoever asks whether an astronaut can fly asks `astroFlightReady`, which knows `hurtUntil`. A mission flown by the autopilot comes down in the sea by the ships (`meetMission`). In the capsule's design `bags` and `right:false` are choices; without them it weighs what it did. Suite: `test-splash.js`.

**Air bags for a lander, and real land (2027-01-01, OV-E5b, `src/airbag.js`, SAVE_VERSION 147):** a robot lander without an upper half may land in air bags (`bags` in its figures). RULE: `groundMove` blows them up at `BAG_HIGH` m, for the autopilot and the player alike, and the engine is off for good from then on. `bagShape` is the lander's shape in `touch.js` while it is in them, so bounces, slopes and boulders are those of any other lander; `bagEnd` judges, and only one that lies still has landed. They hold up to `BAG_MOST` m/s. `tip` is how it lay; `bagTip` turns it upright in the picture only. A capsule on the Earth: `meetGround(at)` is the only judge of the land there. Its kind and colour come from the Earth photograph, its hills are invented but always the same for a place; `meetHill` is the one surface, for the body and the picture. Snow forgives 1.5 m/s, sand .5. Suite: `test-airbag.js`.

**Through the air of another world (2027-01-01, OV-E6a, `src/descent.js`, `src/descent-view.js`, SAVE_VERSION 148):** `airFeels` adds up what the air does to a lander (`airTop`, `airG`, `airHot`, `airHung`), called by `groundMove` alone; `airTold` says it in words. An engine pointed into a wind faster than `fastSpeed` goes out, unless the lander has `K.fast` (Precision Entry, fixed when it is designed). RULE: only into the wind: a lander climbing away burns as ever. `fastStop` is the only judge of whether the supersonic burn is needed, `fastNow` of when. `airDip` is how steeply a lander goes in: the usual angle when that works, else a flatter one, else the burn; the workshop (`gearTry`) and the plan (`groundDip`) both ask it. A crew bears `CREW_BEARS` g. The glow is that of `heat-view.js` with the colours of `GLOW_GAS`; `descentFeel` is the one place that says how hot and how hard, for the picture, the sound and the panel. Missions' own Mars landers get the picture, not the rules. Suite: `test-descent.js`.

**Slowing down in the air to stay (2027-01-01, OV-E6b, `src/skim.js`, `src/skim-view.js`, SAVE_VERSION 149):** aerocapture, flown. Only a ship of your own with a brake (`free.brake`, then `resources.brake`) does it: ask `ownBrakes(a,to)`. `skimRun` is the only physics, for plan, warning and flight alike; the one thing steered is `u`, which way the lift points (1 up, -1 down). `skimFind` is the autopilot, `skimAim` how deep a path should go, `skimStop` the one way into a plan (`marsPlan`, `deepPlan`, `deepIn`, `marsRest`, `slingMars`). RULE: a pass is kept on the leg that begins where the ship comes out: `leg.skim`; while it lasts `moonLegAt` asks `skimAt`, so never read `P.legs` alone for where a ship is. Orders are `leg.skim.hand`; after one `skimSettle` drops the rest of the plan, and `skimMarks` has it worked out again when the ship is out (`P.redo`). RULE: a pass nobody flies any more goes back to the autopilot (`P.given_`). An orbit that still dips into the air gets a `lift` (`skimClimb`). Upper air is `SKIM_AIR`; Venus there is thinner than in `GROUND` on purpose. Missions slow down as they always did, with no pass. Suite: `test-skim.js`.

**What falls (2027-01-01, OV-E7a, `src/stage-fall.js`, `src/stage-view.js`, SAVE_VERSION 150):** `fellOf(spec)` keeps with `state.lastDebrief.fell` where each piece of a rocket was let go; `fellFate(R,n,day)` flies it on (`airFate`, so `enFly` and `heatRun`) and is the only judge; words, card, debrief and picture read it. No chance in it, and nothing in the company may depend on it. `cap.climbs` lets a piece go up before it falls: only dropped pieces have it. `B.root` is the piece whose end is the end of the fall, `B.tied` what comes loose with what. Pieces are lines in `HEAT_PIECES` (`ring`, `upper`, `lower`, `motors`, `casing`, `cover`, `mastof`). On the screen `_orb.fell` is set and `_orb.own` is the piece: like `_orb.home` it keeps the calendar still, and closing writes nothing. The picture is the launch film's own stage, cut by `fellCut` into plates; `userData.kind` on the parts in `vehicle-mesh.js` says which is which. RULE: metal broken by the push is cold: no glow beyond what its own temperature gives. Suite: `test-stages-fall.js`.

**A rocket that comes back down (2027-01-01, OV-E8, `src/fall-film.js`, nothing saved):** the way down of a flight without orbit, in the launch film. `fallDown(q)` asks whether it is on that way, `fallAway(q)` whether it is far from the Cape: then the globe stays and the site does not come back (`fallBlend`), for its ground lies kilometres lower out there. RULE: near the ground the cinematic camera frames the pad, so anything that lands elsewhere must leave that out (`siteFrame`). `q.after` is the seconds since the impact (`flightTail` keeps the film going); `splashProgress` starts there and not before. `fallWarm(plan,t)` is how warm the metal has become, always below what `readHot()` says it would settle at; it goes on from where it was, because a flight by hand is still being written. The glow on the metal is the rocket's own shapes drawn once more (`fallDress`), taken off again by `fallHide`. Suite: `test-fall-film.js`.

**First stages that come back (2027-01-01, OV-E7b, `src/stage-home.js`, `src/stage-home-view.js`, SAVE_VERSION 151):** `state.recovery` is the switch, `state.landBy` {by: 'legs' or 'chute', keep: share of the propellant held back} the choice. `backMasses` puts the kit and what is held back into `stageMasses` for stage 0, so speed, lift-off weight and the flight record all follow; every caller passes the stage's number. `backFly` flies the way down from the flight record, and `backTell` is the only judge: bench, order, settlement (`ctx.stageHome`, fixed at liftoff, or what the pilot flew), last-flight card and picture all read it. RULE: no chance in it, and a loss is named beforehand. Only a rocket with two stages or more can have it, and a solid motor cannot land on legs. `backFit` finds the least that will do, with a tenth over. `wear` of a flight takes the place of the flat 1 (`h.spared`). RULE: a new field of the choice must go through `queueSpecSnapshot`, `loadOrderSpec`, `fullBenchSnapshot`, `applyFullSnapshot`, `hardwareConfig`, `compareHardware` and `specFromConfig`. In pictures the kit is `kit` of `vehicleExtras` (never `home`: that is a capsule's way home); `backKitParts` adds legs and fins as parts of `outside.js`. Watched as a dropped stage (`openFell`): `F.way` is the flown way, `F.broke` the second the air broke it. Suite: `test-stages-home.js`.

**Low orbits decay (2027-01-01, OV-P4d-4, `src/decay.js`, SAVE_VERSION 152):** `thinSizes`/`thinOrbit` are the only judge of how thin air shrinks an orbit, averaged over a lap with `fmAir`; calendar, forecast, last stages and stations all ask them, and the suite flies the same drag second by second to check. `thinTick()` runs each day just before `ocDay()`; below `THIN_END` km `air.js` takes over. `thinView(a)` says whether a craft holds its height, what that costs and how long it lasts; `a.hold===false` lets it sink, and what a capsule needs to come home (`THIN_HOME`) is never spent on it. A reserved craft, one away from the Earth and a working satellite are left alone. A station's height is `siteHigh(fid)` (`fs.high`, none is 400 km): in use it is pushed up with its supplies, closed it is left at `STATION_PARK` and sinks for about five years, and `siteFalls` is its end. RULE: a station may only be lost after warnings and while a tug (`sitePush`) is cheap. The last stage of a flight that reached orbit is in `lastDebrief.fell` with `last`; `fellFate` then has `late` {days, s}. Suite: `test-decay.js`.

**The Slow Star (2027-01-01, a small touch, `src/slow-star.js`, nothing saved):** under a last stage on the last-flight card: who was below it as it burned. `starSeen(F,t0)` picks a real town (`STAR_TOWNS`) where it was night and the fire stood over the horizon, or says why nobody saw it; `openStar(n)` shows that sky, with the true path and the real bright stars (`STAR_SKY`) where they stood. The faint stars and the roofs are invented. Keep it true. Nothing may depend on it. Suite: `test-slow-star.js`.

**Goals near the Earth (2027-01-02, OV-X6 second group, `src/goals.js`, SAVE_VERSION 153):** `do:'up'` (`goalSat`, from `finalizeLaunch`), `'days'` (`goalHome`, called by `freeHome`, the one place where the crew of an own ship is home alive) and `'life'` (`goalLife`, from `landersWork`). They ask nothing of a trip, so `goalsBy` leaves them out: ask `goalApart(G)`. `goalPaid(id,by,days)` pays whatever reached it. `goalDays(R,n)` is how long n people have been up together: `resources.spent` goes with the crew (`crewCross`), `resources.from` notes who joined later, and days docked at a station are added when it leaves. One flight may reach several. Pages wait in `_goalPages` and come one at a time through `goalUp()`; call it where a screen closes. Suite: `test-goals-home.js`.

**The small jets (2027-01-02, OV-G7, `src/rcs.js`, nothing saved):** `rcsNozzles(kind,S)` is where the nozzles of a craft are, from `shipPlan()` or the lander's own blocks; `rcsLevels(A,push,turn)` says which fire for a push (acceleration) and a turn; `rcsDraw(mesh,kind,S,{push,turn,lit,now})` is the one call a screen makes. A turn blows only as it begins and ends. RULE: a new screen where something moves on jets calls it and never draws puffs of its own. `RCS_GAS` is the look of each gas. Suite: `test-rcs.js`.

**Station and base modules (2027-01-02, OV-G8, `src/outpost-art.js`, `src/outpost-plan.js`, nothing saved):** the ten ready modules, ports, wings and own hulls come from `tools/blender/landing/outpost_kit.py` (then `pack_kit.py <folder> outpost`), in metres along x. Without the file the plain shapes of `render.js` stand in: keep both. `kitSkin` makes cloth, foil and metal in the shader. `outpostPlan(ids,mode)` is the one layout of modules nobody has moved: square, each on a real port; `outpostNodes` adds what the player moved. RULE: nothing in an outpost stands or joins at a slant: a tunnel on the ground takes its way from `outpostRoute` (straight or square corners), and every port there is `OUTPOST_LEVEL` high (`assembly3dSiteLift`; what stands on the ground gets a mound). RULE: `outpostWings()` is the one list of wings, for picture, layout and docking; they turn about their own length (`wingsAim`), so keep what they sweep free. The joints in the truss model sit where it says. A reactor is joined by cables (`outpostCable`). Suites: `test-outpost-plan.js`, `test-rcs.js`, `test-assembly3d.js`.

**Fuels (2027-01-02, OV-F1, `src/fuels.js`, nothing saved):** `FUELS` has one row for each propellant and `ENGINES[x].fuel` names it. RULE: never guess a fuel from an engine's name or its `prop` text: ask `fuelOf(engine)`, `fuelKey`, `fuelDense`, `fuelTank` (how much heavier its tank is), `fuelPrice(engine,tonnes)`, `fuelBoils`. Kerosene and oxygen is the measure: 1 for room and tank, $0.02M a tonne; keep it so. Every sum of a tank's weight (`tankStruct`, `inSpaceDry`, `autoStack`) and size (`hangarTankSize(prop,cls,dia,engine)`, `hangarBoosterSize`, `coverTopR`) takes the engine. RULE: on a rocket a tank has the size for the fuel of the engine under it; a lifted tank keeps it in `_fuel` (`fuelStamp`, written by `takeSub`), so it is the same on the floor. An engine name the table does not know boils nothing. `prop` is only the short name shown, and must start with the row's `short`. Suite: `test-fuels.js`.

**Drop-downs, and choosing a fuel (2027-01-02, `src/pick.js`, nothing saved):** RULE (owner's request): choosing one of several things is a drop-down made by `pickHTML(list,at,call,{label})`, never a row of buttons. Buttons stay for doing something, for the pages of a screen, for the speed of time, for flying, and for choices that need a picture. `pickGroup` is the heading of a list of parts. A choice whose things have part cards passes `info` (the table), so a right-click still works. `fuelPickHTML` is the Fuel drop-down with its comparison: in the hangar for the stage that is picked (`fuelChoices`, `fuelTake`), on the transfer stage and on a ship of your own (`fuelChoicesSpace`). Speed and cost come from `computeVehicle` inside `whatIf`, so what it says is what you get; keep it so. Suite: `test-pick.js`.

**Engines and tank construction (2027-01-02, OV-F2 and F2b, `src/data.js`):** RULE: every engine in `ENGINES` is a real one with its published figures (thrust and Isp at sea level and in vacuum, mass); never tune one for balance: change its price, its research or what is asked of it. `test-engines` checks that thrust, flow and Isp agree. `chambers` is how many nozzles one engine has (hangar, film and flames follow through `t.jets`), `wide` a vacuum nozzle. A new engine needs: a row, a `PART_DEFS` entry, a picture (`part_models.py`, its plate in `PLATE`, then `python3 tools/blender/parts.py -- engine_x`; `bpy` is enough), `PART_INFO.engine`, `CAPE3D_ENGINE_HULL` and a research project. Propellants are a research line of their own (`propellants`). Tanks are three choices for the whole vehicle: material, `parts.wall` (`TANK_WALLS`) and `parts.dome` (`TANK_DOMES`); `tankBuild()` multiplies them into `curSigma()` and the build cost; `wallFits` says which wall goes with which material, and `setPart` keeps the two in step. Left alone they change nothing.

**Words (owner's request, 2027-01-02):** RULE: in the game use the terms of the aerospace industry (Δv, dry mass, Isp, max Q, payload fairing, drogue, areal density, hypergolic, aerocapture), not everyday words for them, and the real names of hardware. A sentence of explanation may stand beside a term. Done on the design, flight, orbit, landing, outpost and satellite screens (2027-01-02). Orbits have an apoapsis, a periapsis, an inclination and a period; burns point prograde, retrograde, normal and radial; what is burned is propellant, not fuel.

**A stage that coasts (2027-01-02, `flight-body.js`):** before it lights again on the computer, a stage has attitude-control jets: nose first while the air is felt (q over 3 Pa), above that they only stop its turning. Before, a light upper stage tumbled through its coast. They never act under hand control.

**The Godot implementation (owner, 2027-01-02, `docs/godot/HANDOFF-FROM-MAIN.md`):** ChatGPT builds a native flight on the branch `experiment/godot-flight` (draft PR #5, everything under `native/`), fed by a read-only export of our tables. The two complement each other: never merge that branch, never edit `native/` from here, and do not build a second native flight. RULE: an ID of a propellant, engine, part, metal, shield, parachute, tank construction or research project that was once given out is never renamed or removed without an entry in that file; names may change. RULE: a change to a unit, to what a field means, to engine figures, to the launch record or to the save goes under "Changes to inherit" there, in the same commit. Suite: `test-shared-ids.js`; new IDs are added with `SHARED_IDS=tests/shared-ids.json`. Read their `native/integration/HANDOFF.md` at the start of a session if that branch has moved.

**What the small jets burn (2027-01-02, OV-F3, `src/rcs-fuel.js`, SAVE_VERSION 155):** `RCS_FUELS` has one row for each RCS propellant, with real figures and a real thruster. RULE: a choice that is not made is the standard set (`RCS_STOCK`), which must weigh and cost what it always did; `rcsOver` gives the difference. `rcsKit(id,dv,t)` is the one sum of a set's mass. A ship of your own has `free.rcs` {gas, dv} (`freeRcsNew` picks the best known for a new one), in orbit `resources.rcs`; a capsule and a lander have `gas`. `rcsDay` lets peroxide fade; `rcsStale` takes the lift from a capsule whose peroxide is too old, in `homeOf` and `airBody`, so that forecast and flight agree. A new gas needs its line in `RCS_GAS` and in `PART_INFO.rcs`. Suite: `test-rcs-fuel.js`.

**Footprints (2026-12-31, a small touch, `src/footprints.js`, nothing saved):** `printWay(s)` is the walk of a crew from the ladder to the nearest good boulder and back, worked out from where the lander stands; `printsNow(s,t)` how many there are and how clear. `PRINT_LIFE` holds what each world does to them: keep it true. Nothing may depend on them. Suite: `test-footprints.js`.

**Measured ground (2026-12-31, OV-X7e step 4, `src/maps.js`, `tools/maps/`, SAVE_VERSION 138):** the Moon, Mars, Mercury and Venus have their true heights, Pluto and Charon on the half that was seen: `assets/ground-map-<world>.js`, made by `shrink.py`, or `fill.py` for the last three (USGS files, downloaded by hand, not in the repo), and `pack.js`, which puts invented hills into the map where nobody has looked. RULE: sharp tiles must not lie over one another. `mapOf(b)` is the map or null; without the file, as in most suites, the ground is invented as before. RULE: `mapAt` and `MAP_GLSL` are one sum written twice, like `reliefAt` and `RELIEF_GLSL`, which add the small hills to it; compare the two on a graphics card after a change. RULE: ground there lies from 9 km under to 21 km over the smooth ball, so ask `reliefTop(b)`, never `RELIEF_TOP`, and never take height over the ball for height over the ground. In the picture `groundDatum` moves ball and land to the usual height near by; a mission's own lander still comes down on the ball, so there the land is moved to meet it (`uDatum`). The ground under the eye reaches 300 km (`MAP_FAR`) and the ball has a hole there (`uHole`). In `groundPlan` the first tries end over the ground (`brief`), because land elsewhere may be kilometres higher; when every try runs into hills (`hills`) it stops higher up and comes down from there. Names in `MAP_GLSL` must not clash with those of the patch (`uM` did). The maps are unpacked in the background after loading (`mapWarm`). Suite: `test-maps.js`.

**Heat, cold and pressure (2026-12-31, OV-X7d, `src/endure.js`, SAVE_VERSION 139):** `endure(b,site,t,design,o)` is the only judge of how long a lander of one's own lasts: it steps through the days and nights of that place, with the warmth inside, the batteries and the wear (0 to 1). The list of places, the panel (`endureNow`, `endureRows`), the workshop (`endureHTML`, `endureGuard`) and the end (`s.until`) all read it. No chance in it. Stored are only `sec`, the second it landed, and `hurt`. A part says what it does in its own fields (`leak`, `leakAir`, `sheds`, `soaks`, `warm`, `holds_`, `cools`), listed at the top of the file; `holds` without the line is what a leg carries. A new world needs its row in `GROUND_HEAT`. RULE: ask `groundTemp` and `groundBar` for the place, because Venus is cooler and thinner high up. The missions' own landings (`landing.js`) know none of this, so the *Protection* tab shows only for a ship of one's own. New part meshes can be made without Blender itself: `pip install bpy`, then run `lander_kit.py` with python; copy only the new parts into `assets/lander-kit.js`. Suite: `test-endure.js`.

**What a standing lander brings in (2026-12-31, OV-X7f, `src/findings.js`, SAVE_VERSION 140):** `findUpTo(s,t)` is the only writer of the science a standing lander sends: the difference of `findShare` between two moments, so it does not matter how the days are counted and looking twice pays once. `s.worth` is fixed at the first look (`findValue`: the world, the instruments, how new the place is), `s.sci` is what it sent, `s.seen` up to when. Asleep it sends nothing (`endureAwake`). A record is a line in `FIND_RECORDS` and pays reputation once (`state.standing`). `landersDay()` runs every day from `tickContinuousDay`, also when no flight is under way: before, a standing lander was then never looked after. RULE: this and goals are the only two ways a ship of one's own earns anything. A new world needs its number in `FIND_WORLDS`. Suite: `test-findings.js`.

**Parts that move (2026-12-31, OV-G5, `src/joints.js`, nothing saved):** a mesh may be made of pieces: in Blender `piece(i)` marks what belongs together (kept in the fourth byte of each normal) and `JOINTS[part]` notes what it turns on; `landGeo` reads both into `g.userData.joints`. `jointsPose` moves the vertices, so a leg stays one mesh and its shadow goes with it. `legPose(g,k)`: folded 1, out 0; the steps are `LEG_STEPS`, the whole takes `LEG_TIME`. L or a button turns them (`legsTurn`). `legState` {t, k, to, stuck} keeps it (never `legs`: that is a flight's path); flown by hand it is on the state `S`, and the ground feels it: `touchShape` stands the feet where `legFoot` says, so landing without legs is a hard landing or worse. On a lander or a mission that flies itself it is for the eye, and `legsDue` has them locked in time. The Moon's own landing screen always has them out. RULE: `legFoot` (rules) and `legTurns` (picture) are one sum; `test-joints` compares them, and the foot when it is out with `lander.js`. RULE: a leg's braces must reach at every k, or they leave their tubes. The ladder follows the leg it is fixed to (`ladderLeg`). `dishesAim(G,to,dt)` turns every dish of a hull; a satellite's dishes are fixed on purpose: the craft points them. Sound: `legsHear` decides; `legsMotor` runs as long as it is called and dies by itself, `legsSound` is a latch. `capeDishGoals` gives the Cape's dishes what is really up. Put single parts into a kit with `pack_kit.py <folder> <kit> part,part`. Suite: `test-joints.js`.

**What a part is (2026-12-31, OV-UI2, `src/part-info.js`, nothing saved):** RULE: a part has its real name (`name`) and a plain line on what it does (`about`), and a line in `PART_INFO` (what it is, where a real one flew): `test-part-info` fails without one. Keep those true; figures on the card come from the tables. Inside a sentence write `partLow(d.name)`, never `.toLowerCase()`, which spoils RCS and CO₂. `partInfoAt(e)` finds the part under the mouse: a card in a list needs `data-part`, `data-partid` or `data-info="table:id"`. A right-drag is not a question. **In flight** (launch, orbit screen, world map) `partFlightHit` finds the piece by `userData.info` ('table:id') on the mesh: a new piece of a craft needs it, and a line in `SHIP_PIECES` and `PART_INFO.ship` if no workshop has it. RULE: the live figures (`partLiveRows`) come from `readFacts` and `stateFacts` only.

**The landing on Mars (2026-12-28, OV-W4c-3b, `src/mars-land.js`, SAVE_VERSION 127):** `P.site` (never `P.place`, which many Moon paths test) says where. The lander is never stored: `marsLander(P,t)` works out where it is from the moments `part`, `down`, `up` and `climb`; `moonLander`, `moonLanderPose`, `moonLanderInfo` and `moonDownSkip` hand a planet's flight on to it. RULE: `marsLandPlan` is the only place that sets those moments, for the launch plan and for a replan alike, because they fit one orbit: change the orbit and it must be asked again. `marsAxes(t)` is the way Mars faces, for the picture, the places and the path. `marsTouched` is the one writer of `state.marsSites`. Close ground is `groundAt` for any world with an entry in `V.floors`. The shield and parachute are `assets/mars-kit.js` (`tools/blender/landing/mars_kit.py`); the parachute is packed at 0.4 of its size. Suite: `test-mars-land.js`.

**A launch without a mission (2026-12-28, OV-X1, `src/free-flight.js`, SAVE_VERSION 128):** a ship of your own is a job in `contractOffers` with `free` {go, seats, days} and an `orbitDeployment`; ask `isFree(m)`. It has no `profile`, so every sum treats it as a launch to low orbit; `freeSync(m)` works out its payload, and changes nothing once a rocket is ordered (`freeSet`). RULE: by itself it pays no money, reputation, science or support and completes nothing (only a goal does, `goals.js`); anything new that rewards a success must leave out `m.free`. RULE: ask `rideStage(m, order)` for the engine stage that rides on top, never `state.transfer`, wherever a rocket is drawn. In orbit the ship's own figures are in `asset.resources` (`dry`, `ve`, `tank`, `eng`, `seats`, `air`, `spent`), read through `ocDry`, `ocVe`, `ocLeft` and `airLeft`. `freeDay()` counts the air and brings the crew home. Suite: `test-free-flight.js`.

**Go somewhere (2026-12-28, OV-X2a, `src/own-trip.js`, SAVE_VERSION 129):** a craft in orbit goes to the Moon with no mission. It is a Moon flight like any other (`ctx.moon`, the map, the hands), with `kind:'own'` and `craft`: ask `isOwn(rec)` and `ownTrip(asset)`. RULE: the asset stays in `state.orbitAssets`, the one owner of crew and hull; anything new that acts on a craft in orbit must first refuse one with `ownTrip(a)`. `P.fuel` is the truth while it is away and `ownKeep()` writes it into the tanks. `ownPlan` plans from an orbit of the Earth, `ownRest` from anywhere (for `moonAgain`), `ownOffer`/`ownChoices` say what a choice costs; the screens only show those. `P.open` means no end: never read `P.home` as a date then. Its end is `ownReaches`, never `finalizeLaunch`. The odds are drawn once as it leaves (`ownDraw`); a fault takes the engine or the air, and `moonAgain` looks for a way home with what is left. Suite: `test-own-trip.js`.

**Go somewhere, the planets (2026-12-28, OV-X2b, `src/own-far.js`, SAVE_VERSION 130):** as OV-X2a, for every row of `TRIP_TO`; `P.what` then has `to`, `kind`, `trip` (as `trips.js`) and `air`, and the asset's `bodyId` is that world. `ownDates` looks for the good days with the real cost of leaving from this orbit (`ownLeaveCost`), `ownFarPlan` works a trip out, `ownFarOffer` and `ownFarChoices` say what it costs, `ownFarRest` is the way on from anywhere. RULE: an orbit of the Earth keeps its plane, so never price a departure from the figures in `trips.js` alone; `ownClimb` picks straight away or the high loop (`rise`, `tilt`, then `go`). A plan handed a moment to leave takes it from `what.goAt`. `deepLeave` is the one way home from an orbit beyond Mars. Every sum of what is left goes through `ownSpend`, which counts what boils away. Suite: `test-own-far.js`.

**Refuelling in orbit (2026-12-28, OV-X2c, `src/refuel.js`, SAVE_VERSION 131):** two docked craft pump propellant from one to the other. RULE: `pumpWhy(from,to)` is the only judge of whether it can be done and `pumpRoom` of how much; both need a tank and the same propellant. A tanker is no kind of its own: it is a ship of your own without a crew (`tankerFor(id)`). `free.go.prop` is what the tanks hold and decides the size and the weight empty; what is in them at launch is `freeFill(go)`, so never take `prop` for the fuel aboard. `free.aim` `with:<id>` sends a launch into the plane of that craft (`freeWithWay`). Suite: `test-refuel.js`.

**Space walks (2026-12-28, OV-P4d-3, `src/walk.js`):** `_orb.walk` is the walk under way, on the orbit screen, for a free or a docked craft. Places are right, up, forward from the middle of the craft. RULE: `walkSolids()` is what can be touched and is made from `shipPlan()`, so a new piece of a ship needs a line there; `walkJobs()` is the list of what there is to do outside, and a new repair is a line there and in `walkDone()`; `walkWhy()` says who may go. `WALK_KIT` holds the line and the three jet packs; each pack is a research project (`jet_pack`, `jet_pack_2`, `jet_pack_3`) and `walkJet()` gives the best one. While somebody is out the craft beside it hold still. Nobody can be lost: they are pulled in, or the ship fetches them (`walkFetch`). People move with `crewCross(a,b)` only, which shares the air; someone who joins another crew is in `asset.guests`. The astronaut is `assets/suit-kit.js` (`tools/blender/landing/suit_kit.py`, which writes it without `pack_kit.py`; `draft preview` after the folder is a quick look); keep its joints equal to `WALK_JOINTS` and its chest port to `WALK_PORT`. Second suit (2026-12-30), after the owner's reference: the pieces with `u` are drawn with one baked sheet (`suitGeo`, `suitMats`), the ribbed elbows and knees follow the bend (`suitBend`), the visor mirrors the Earth (`suitSky`), and the hose (`hoseLay`) hangs on `coupling`; with a jet pack `cap` closes the port. The camera goes round the astronaut by `V.swing` (`walkSwing`, `walkFront`, key C, right drag); it never turns them, so read the way they face from `walkEyes(W)` and the camera's from `walkSeen(W,V)`. Suite: `test-walk.js`. Jet packs are wider than the hatch: `walkRack()` says where one waits (on the service section, `WALK_PACKS` holds the sizes of the meshes), everybody goes out on the line, and `walkTask()` puts the pack on or back there. `W.kit` is what they wear now, `W.flew` whether they flew free on this walk. RULE: the pack on its rack is a box in `near[0].B`, the last one, and is gone while it is worn; `rackShow()` draws both.

**One map (2026-12-28, OV-W11a, `src/world-plan.js`, nothing saved):** the world map is the only map. The old Solar System page, its pop-out and its three drawings are gone (OV-W11b): `setTab('map')` opens the world map over the page that is there, so there is no `state.tab==='map'`; mentions of `map3dTick`, `remountMap3D`, `MapScene` or the Solar Map elsewhere in this file are history. `selectBody(id)` opens the map at a world from anywhere. `worldBodyHTML(id)` is the panel of a world and `openPlan()` opens the trip planner there. RULE: draw the map at `planTime(V)`, not `ocNow()`: while a trip is planned the picture is that of its launch day. `ocNow()` is the company's time. RULE: figures shown there go through `planRead()`, because `windowsFor` writes to `state.windows`. The planner is drawn only there (`planOn()`); without 3D it has its own small map. `setTab` closes the map. Suite: `test-world-plan.js`.

**The readouts (2026-12-28, OV-UI1, `src/readouts.js`, nothing in the save):** `readFacts(screen)` is the only judge of what can be read, as sections of rows; a new figure is a row there, never another box. It only reads the flight and leaves out what the game does not track. Temperatures are what a surface settles at (`readHot` in air, `readCold` in space), worked out for show: nothing in a flight depends on them. RULE: colours on a flight screen come from `--rd-ink`, `--rd-dim`, `--rd-mark`, `--rd-line`, `--rd-bad`, `--rd-press`, `--rd-bg` (`body[data-read]`), never a fixed light colour: one set is dark on light. A new panel goes in `READ_PANELS` so it can be moved. Suite: `test-readouts.js`.

**Mars trips (2026-12-24, OV-C5.6, SAVE_VERSION 92):** RULE: a Mars mission's burns, coasts and days come from its trip, never from the figures in `MISSIONS`. `curMission()`/`missionWithArch()` carry it as `m.trip` (the committed one, else the next good one); `simulateMission`, `missionMassManifest` and `launchCommitmentQuote` add it to a plain mission through `asFlown`. Commit with `commitTrip`; read windows with `windowsFor`/`tripWindows`, not `computeWindows('mars')`. A flight keeps its path in `rec.trip` and every map asks `tripShip`. Maths in `src/trips.js`, page in `src/trip-page.js`. Orbital longitudes are for 1 January 1942.

**Progression and races (2026-12-24, OV-C5.4, SAVE_VERSION 91):** RULE: who was first is not the same as which contract was flown. Ask `featDone(missionId)` (table `FEAT_SHOWN_BY`) for "has this been done", `state.completed[id]` for the contract, its pay,
Program credit and unlocks. A rival's real date is `rivalClaimYear(r,f)`, never `f.year`. The team limit on odds is `teamRelLimit(...)`, which lets parts count; `teamRelCeiling()` is the figure for standard parts. Measure with `node tools/progression-report.js`
(about a minute; `--only racing` plays for the Moon). Suite: `test-progression-race.js`.
**Strategy measurements (2026-12-24, OV-C5.3):** `node tools/strategy-report.js` compares a service company, an exploration program and an infrastructure operator over a career, by decade and by kind of job. Run it before and after any change to
payouts, running costs or late-game spending.

**Comprehensive evaluation (2026-11-19, Claude):** `EVALUATION-2026-11-COMPREHENSIVE.md` + ROADMAP "Comprehensive evaluation
follow-ups". SAVE_VERSION 77. RULE: vehicle reliability = `processRel` (capped) × `hardwareMaturity(m).factor` — engine
rating × qualification, applied AFTER the difficulty cap; never fold new reliability terms into the capped sum if they
must matter late. RULE: a surface base's tier is DERIVED (`baseTierFor`) — don't store it; `fs.tierSeen` only records
announcements. RULE: the LEO depot has a capacity (`depotCapacity`); production beyond it is exported monthly. RULE:
mothballed facilities are skipped by every per-tick facility loop — a new loop over `state.facilities` must check
`facilityMothballed`. RULE: bridge-loan service amortizes against `state.loanBalance`; service with no balance stays
perpetual (Gate 3 tests rely on that). Bot: `BOT_TEST/RELCUT/SHOCK=Y:f/SCIENCE/BASE` strategy knobs. Suites
`test-comprehensive-p1.js`, `test-comprehensive-bases.js`. Full sweep 196/197 + 1 intentional skip.

**Part trade-offs (2026-12-22, Claude, branch `part-tradeoffs`):** SAVE_VERSION 83 (78 on `main` before the merge). RULE: a part option's reliability is `haz` (a multiplier on its
subsystem's hazard, `partsHazardMult`), never a flat number in the capped sum; `adv:{era,haz}` makes it an advanced part that
qualifies through `state.partHeritage`. RULE: fit parts through `setPart`/`partUnlocked`. Suite: `test-part-tradeoffs.js`.

**Station tiers (2026-12-22, Claude, branch `station-tiers`):** RULE: tiers are DERIVED (`stationTierFor`); anything the program uses reads
`stationServiceTier()` (0 when starved/mothballed). `outpostTierFor`/`outpostTiers` cover both ladders; `fs.tierBest` stops repeat rep.
RULE: `.flag` is a flex row — wrap mixed inline content in one `<span>`. Suite: `test-station-tiers.js`.

**Redesign and `main` merged (2026-12-22, OV-R1, Claude, branch `roadmap-consolidation`):** RULE: any chance of success shown to the player comes from
`shownOdds(m,v,sim)` or a quote's `successProbability`, never `v.reliability`, which leaves out parts, crew, family record, known flaws and the team
ceiling. Suite: `test-redesign-merge.js`. The sweep runs in parallel with `run-gate0-evidence.js --jobs 6` (about 30 s).

**Tool repairs (2026-12-22, OV-R5, Claude, branch `r5-tool-repairs`):** RULE: a test that forces a flight's outcome and then checks what
follows wraps the launch in `quietFlight(()=>…)` from `tests/harness.js`. `_devForceOutcome` does not cover amber live calls or in-flight
anomalies. RULE: `_design` in the bot rejects on cheap necessary conditions before the full check; keep any new filter exact, and compare
output with the old bot byte for byte. `StationScene` and `FlightScene` are gone; flights draw in 3D or on the 2D canvas.

**In progress:** (none claimed right now).
> When you start a task, replace this line with: `<task> — <Claude|Codex> — started <date>`.
> When done, clear it back to "(none claimed right now)" and add your entry to the history below.

**Human-blocked — needs a real browser, no agent can close these:**
- `BENCH_V2` flipped to `true` 2026-11-14 at the owner's request (part bench now visible on the
  Design Bench). Since E3.7 (2026-11-14) it drives the FLOWN rocket: part edits write
  `state.stages`/`state.boosters` (`benchCommit`), slider/family/blueprint edits regenerate the graph
  (`benchBuild` signature sync), payload comes from the mission, and aero drag is real flight physics
  (`aeroLossFrac`, applied in `computeVehicle` + `simulateMission`'s launch leg, never in
  `stackPerformance`). Human playtest still unrun: ROADMAP.md OV-R3.
- Gate 6 browser items: re-capture `docs/ui-baseline/` (every existing file is smaller than its
  filename claims — `command-1920x1080.png` is actually 1003×1072, so no before/after comparison
  against them is valid). The palettes are now LIVE (2026-11-14 layout/theme pass: Mission Dark,
  Control Room Green, Apollo Beige, and opt-in Era-evolving) and were reviewed in headless-Firefox
  screenshots — a human eye on them is still worthwhile.
- Gate 3's engineering/design/aesthetic final re-audits never ran (agent hit its usage limit), so
  Gate 3 is not fully signed off.

**Gate system (Codex's adversarial-review track, separate from Tiers/ROADMAP).** Contracts live in
`docs/GATE-N-CONTRACTS.md`; evidence in `docs/evidence/`. Shipped: Gate 0 (baseline), 1 (authority),
2 (atomic launch), 3 (economic continuity + bankruptcy reorg), 5 (honest trajectory), 6 (presentation
polish). **Gate 4 (onboarding / progressive disclosure)** was skipped by the gate track; a first pass
landed 2026-11-14 outside it (First Flight checklist, Basic view that hides not-yet-useful tabs, new
games start in Basic — see ROADMAP-HISTORY.md "#4 onboarding"). No Gate 4 contract or adversarial
review exists for it. A Gate 7 is referenced in `GATE-1-CONTRACTS.md` but never defined.

**Gate 6 — presentation polish (Claude, 2026-08-11/12), all seven findings addressed:**
- **F1/F5 palettes + contrast** — all six theme/era blocks previously held BYTE-IDENTICAL values
  while the source comments claimed distinct palettes; Apollo Beige and Control Room Green both
  rendered the default blue. Palettes are now solved numerically so contrast holds by construction.
  Default keeps its shipped surfaces; only 3 failing tokens moved (`--dim` 2.72:1 → 4.70:1,
  `--bad`/`--dom-military` 4.33 → 4.67). `test-theme-palettes.js` 274 checks.
  RULE: domain hues are a SEMANTIC language and must stay stable across palettes, not drift toward
  each theme. The inherited wheel had `dom-exploration` and `dom-warn` **3.5° apart** — two of seven
  domains were effectively one colour. Re-spaced to clear 20°.
  RULE: my own hand-set "fix" for that made it WORSE (12.7°). Solve colour numerically and verify;
  do not eyeball hex.
- **F2 token coverage — RE-SCOPED, original premise was wrong** — "662 literals vs a 47-token
  system" implied a mechanical migration. Measurement killed it: only **3** literals in render.js
  exactly matched a token value, and **82% of distinct literals are used exactly once**, so
  promoting even the top 50 repeated colours covers ~32% of occurrences. It is not one system
  half-applied; it is one system plus ~300 one-off decisions never systematised. Scope became
  "named chrome surfaces resolve through tokens": new `--label` token, 28 substitutions in the Solar
  Map DOM overlays. `test-themeable-surfaces.js` 20 checks.
  RULE: the planned `test-token-drift.js` literal-count ratchet was ABANDONED — it would have passed
  while the UI stayed exactly as incoherent. Assert the perceivable property, not a proxy metric.
- **F3 typography** — `--sans` named fonts that were never bundled and had no `@font-face`, so a
  Linux/ChromeOS player fell through to `system-ui` in a non-condensed face. Bundled Roboto
  Condensed (SIL OFL 1.1) — chosen because it was ALREADY second in the fallback chain, so machines
  that had it see zero change. Variable font (wght 100-900, no wdth axis), so `font-stretch:
  condensed` was a no-op and is removed. Subsetted to 459 glyphs / 78KB from a real source scan, and
  embedded as a `data:` URI — same `file://` fix `embeddedTextureScript()` already uses for
  textures. `test-typography.js` 23 checks (decodes the base64 and validates it as a real WOFF2).
- **F6 reduced-motion** — the preference appeared ONCE in the whole codebase, in CSS, and zero times
  in JS: every animation ignored it. New shared `reducedMotion()` accessor in shell.js (loads before
  flight.js/render.js). Six fix points: flight Max-Q shake, `cape3dTick`, `map3dTick`, `earthLoop`,
  the three `drawCape(t)` callers unified onto one `ambientClockT()` helper, and CapeScene's pad-smoke
  emitter. `assembly3dLoop` checked and correctly left alone (camera is fully user-driven).
  Each freeze point was verified NOT to carry information first — launch/reentry state lives in
  `root.userData`, planets are driven by `d` (sim day), ground track is inclination-based.
  `tests/harness.js` gained a `matchMedia` stub (there was no way to test either state headlessly).
  `test-reduced-motion.js` 24 checks.
- **F7 dead tokens, 2 of 3** — removed `--cc-hero-navy-raised` (0 uses) and a `--hud-*`
  redeclaration that was 3/5 byte-identical to `:root`. `test-dead-tokens.js` 4 checks.
  RULE: the third item (merge `--cc-hero-*` into `--hud-*`) was DEFERRED because the premise was
  wrong. `.shell.command-hero` and `body.command-mode` toggle from the same state and form a
  deliberate two-tier system — cc-hero applies directly to header/opsbar with no viewport gate AND
  is bridged into hud-* only at ≥1101px. Flattening would likely break that breakpoint.
- **F4 (out of scope, belongs to Gate 1):** `renderCCLegacyStrip()` is called from NO production
  path — only from `tests/browser/gate0-launch-flow.js`, which synthesises the `commandLegacy`
  surface that Gate 1's ready-hull check then asserts against. That contract validates a route no
  player can reach and will pass forever regardless of the real UI.
- **F8 (closed 2026-12-22):** `fill="var(--ignite)"` as an SVG attribute works: Firefox 161 gives the same color as `style=`.
  `test-themeable-surfaces.js` now checks that each such attribute names a declared token.

**Earlier work (newest first) — see History and ROADMAP-HISTORY.md for full detail:**
- Tiers 0–3 playability passes (Claude, 2026-08-04→10) — Tier 1 complete (anomaly pool, near-miss
  attribution, 2060 Chronicle bookend); Tier 2 (rival strip, crisis Horizon card, crisis pool 3→9,
  outer-system bases at Callisto/Titan with a hazard mechanic, all 98 research nodes era-gated);
  Tier 3 (`uiLayerBtn`, persistent annals archive).
- Codex bankruptcy reorganization system pulled and verified (141/143 suites at the time).
- Solar Map D-pass + pop-out (Claude) — root cause of the pop-out bug was the map destroying and
  rebuilding its WebGL context on every tab switch, exhausting the browser's context cap; fixed by
  `remountMap3D()` reparenting the live canvas.
- Money/Budget Option C investor-confidence surcharge; Solar Map A/B/C slices.
- Flight overlay unification, anomaly modal → `openFlightForDecision`, press-and-hold time advance.
- Fleet Registry (#115), inclination physics (#114), tracking-station network (#89).
- Flight 3D work (Codex + Claude), tech tree 110→98 nodes, security audit `TECH-AUDIT-2026-07.md`.

**RULES worth keeping in front of you (each one cost real time):**
- **Grep before asserting.** FIVE separate reviews have now flagged something as missing that
  already existed: the decision system, the crisis system, B5's "placeholders", C7's facility
  specialization, and Gate 6's F2/F7 premises. When a review says "build X", read the code first.
- **Headers lie; verify against the codebase.** The 2026-08-12 roadmap archival found three sections
  whose own titles said "not built" and which were in fact shipped.
- **Don't hardcode a growing collection's size in an assertion** (an A3 test asserted
  `crisisProximity().length===3` and broke correctly).
- **Measure rates, don't estimate them** (the near-miss "~1 in 4" scoping estimate measured ~11%).
- **A checklist can be `[x]` from its ORIGINAL scoping commit despite nothing being built** — hit on
  Tier 3.1 AND 3.2, both confirmed via `git log -S`. Check before trusting a tick.
- **A test that passes but cannot fail is worthless.** Every Gate 6 suite was run against pre-fix
  source to confirm it actually fails there (47, 13, 12, 2 failures respectively).

**Standing conventions (both agents, keep doing):**
- Always re-pull `main` HEAD before starting anything — state moves between sessions.
- One dedicated test file per feature/slice; run it first when debugging anything adjacent before
  assuming a regression is new.
- Grep every external reference to an id/function BEFORE renaming or removing it (how the tech-tree
  merges and dead-capstone fixes stayed safe).
- Tag intentional, test-visible behavior changes in the commit message with a leading
  `BEHAVIOR CHANGE:` line — saves the other agent from reverse-engineering "regression or on
  purpose" from scratch (cost real time twice this week: the post-failure hold screen, the 0.1×
  default speed).
- Claim a task in the STATUS block above before starting it; clear the claim when you push.
- `ROADMAP-HISTORY.md` and the History section below stay pure-append, always. This STATUS block is the
  one full-overwrite exception: rewrite it each session; never touch anything past the divider.
- **Keep `ROADMAP.md` short and in order.** It holds open steps, one line per finished step, parked ideas
  and the decision log. When a step is done, put the write-up at the end of `ROADMAP-HISTORY.md` and leave
  one ticked line with the commit. It grew to 210KB twice when write-ups stayed in it. Verify completion
  against the codebase, not a heading or a tick, and check for links into anything you move.
- The Git Data API push itself is a conflict guard: pushing against a stale base SHA fails outright
  rather than silently overwriting the other agent's work. If a push fails, re-pull, don't force.
- **SAVE COMPATIBILITY IS NOT REQUIRED (owner directive, 2026-07-28).** This is a single-player game
  with a single player — Shamus — and there is no released install base to protect. Save-breaking
  changes are explicitly acceptable. Do NOT contort a design to preserve backwards compatibility, and
  do NOT add lazy-default guards, grandfather clauses, or `migrate*()` functions purely for the sake of
  old saves. If the clean implementation requires a save format change, take it.
  - Still bump `SAVE_VERSION` and add an entry to `docs/SAVE-VERSIONS.md` — the history is useful as a
    changelog of what state exists and why, independent of migration.
  - Still keep the forward-version guard on load (a newer save opened by an older build should warn,
    not silently corrupt) — that protects Shamus from his own two-agent workflow, not an install base.
  - Existing lazy-default/grandfather code is NOT to be ripped out wholesale on the strength of this
    note. Much of it now doubles as ordinary defensive coding against malformed state. Remove it only
    where it is demonstrably dead weight in a slice you are already touching.

---

## History (pure append below — do not edit or reorder existing entries)

Entries through 2026-07-26 were archived to `ROADMAP-HISTORY.md` on 2026-08-12 (see
"Archived from CLAUDE.md History" there). This zone stays pure-append: add new session
writeups below, newest last, and never edit or reorder an existing entry.

### 2026-08-15 — Docking D0 compatibility authority + D1 mission rendezvous (Codex)

Shipped the first two slices of `docs/DOCKING-SYSTEM-SCOPE.md`. D0 adds pure JSON-safe docking
interface/actor/operation/capability records, exact compatibility and adapter results, immutable
reservation/release transitions, ownership audits, and build-frozen port/guidance fitment. D1 routes
LOR, EOR and optional orbital assembly through exact mission operations, adds the named Rendezvous &
docking reliability/debrief phase, gates `dock_latch` on a real operation, and emits generalized
read-only actor/target presentation specs. Existing module-delivery settlement and visuals remain
unchanged for D2/D5. Focused docking tests are 83/83 and the anomaly contract is 25/25; see
`ROADMAP-HISTORY.md` for the full validation note and the nine unrelated current-HEAD suite failures.

### 2026-08-15 — Docking D2 station visits and transfer settlement (Codex)

Shipped capsule/pod visits to LEO stations. Core Habitats expose one visiting berth and Docking Nodes
add two, wholly separate from permanent module capacity. Crew rotations, flown resupply and LEO
module delivery now reserve one exact station interface in the mission/build snapshot; hard dock
applies an allowed crew/cargo/permanent-module transfer exactly once, then either releases for the
same-mission return or persists a station-local visitor with exact berth and hull ownership. Surface
base module arrivals are labeled cargo handoffs, not orbital docks. Save v64 records visiting berths,
reservations, transfer receipts, docked visitors and `docked` hull state. The two new suites pass
38/38; all focused docking/station suites pass 228/228 and selected Gate 2/3 ownership checks pass
55/55; the full sweep is 150/160 plus one intentional skip, with the
same nine baseline failures and no new red suite.

### 2026-08-15 — Docking D3 persistent orbit assets and separate-launch rendezvous (Codex)

Shipped canonical `state.orbitAssets[]` ownership for free/reserved/docked capsules, pods, tugs and
targets, plus `in-orbit` hull state and save v65. Deployment launches and station releases preserve an
exact hull between turns. A later launch reserves one target interface, freezes explicit actor/target
fitment, and converts hard dock into reciprocal persistent links; failure, cancellation and target
removal clean up only the owning reservation. Fleet Registry actions, Outliner entries, empire strip,
and SVG/Phaser/Three Solar Map badges share the same collection. The two D3 suites pass 35/35; the
focused D0–D3/station/lifecycle/registry/map set passes 367/367, Gate 2 is 49/49, Gate 3 is 96/96, and
the 162-suite sweep adds no failure beyond the same nine baseline suites (plus one intentional skip).

### 2026-08-15 — Docking D4 persistent operations and services (Codex)

Shipped save-v66 `state.orbitOps[]` command/receipt authority for existing orbital craft. Two exact
ports now enter durable stationkeeping, charge one replay-safe 25 m/s reserve increment per attempt,
and can wave off, retry from wave-off or soft capture, then soft-capture or hard-dock. Linked craft can
undock their shared ports; free craft can relocate or return with exact recovered/expended hull
disposition. Typed hard-dock actions move named crew, numeric cargo and propellant exactly once;
station visitors exchange crew, the LEO depot refuels fuel-capable pods/tugs, and power/data service
receipts provide later satellite/tug hooks. Fleet Registry consoles expose the complete D4 loop.

`test-docking-operations.js` and `test-docking-services.js` add 34/34 checks; the focused D0–D4 docking
set passes 190/190. Gate 2 remains 49/49 and Gate 3 remains 96/96. The 164-suite sweep has 154 real
passes plus one intentional skip and the same nine baseline failures; build parity, generated-script
syntax and `git diff --check` are clean. D5 presentation/automation/balance remains.

### 2026-08-15 — Docking D5 presentation, automation and balance (Codex)

Shipped the final generalized-docking slice. Flight settlement freezes the actual launched vehicle
shape/livery for the actor and any separately launched target, plus the same renderer-neutral station
nodes and saved layout consumed by the Three/SVG assembly bench. The Canvas/WebGL-2D docking card now
shows typed station modules or the second vehicle, range/closing-rate/reserve/capture telemetry, a
persisted first-docking ceremony, 1.8-second proven automated playback, and a quiet settled
reduced-motion frame. Save v67 carries presentation history only; reliability and 25 m/s rendezvous
attempt cost are unchanged. Firefox checks at 1280–1600px covered capsule/capsule, capsule/station and
pod/station, and caught/fixed crewed docking being covered by the 3D reentry phase. The D5 suite passes
17/17, Gate 2 remains 49/49, Gate 3 remains 96/96, and the full sweep is 155/165 plus one intentional
skip and the same nine baseline failures.

### 2026-09-07 — Codex review recommendations passed on

Recorded the engineering, realism, and gameplay recommendations in
`docs/HANDOFF-CODEX-2026-09-07.md`, linked from this STATUS and the README. The
handoff distinguishes the committed mission-mass fix (`1634a3f`, draft PR #2)
from pending work, records its validation limits, and proposes failure learning,
logistics planning, then personnel assignment as the next gameplay slices.
Documentation only; no additional game behavior changes.
