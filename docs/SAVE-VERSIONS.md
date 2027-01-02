# Orbital Ventures — Save Version History

Per-version record of every `SAVE_VERSION` bump and what it added to persisted state.
Extracted verbatim from `src/save.js` on 2026-07-28 — the history had accumulated as a
single ~12,800-character inline comment (one line of it was 9,459 characters), which made
`save.js` 42% comment by volume and the block itself undiffable. The text below is unchanged;
only the formatting is new.

## Conventions

**Backwards compatibility is NOT required (owner directive, 2026-07-28).** This is a single-player
game with a single player and no released install base. Save-breaking changes are acceptable. Do not
add lazy-default guards, grandfather clauses, or `migrate*()` functions purely to keep old saves
loading — if the clean implementation needs a format change, take it.

Two things still apply:

- **Bump `SAVE_VERSION` and add an entry below anyway.** This history is useful as a record of what
  persisted state exists and why, independent of any migration concern.
- **Keep the forward-version guard on load.** A save written by a newer build opened in an older one
  should warn rather than silently misread — that protects against the two-agent workflow, not an
  install base.

## v155 — OV-F3 what the small jets burn: `free.rcs` {gas, dv} (none is the standard set), `gas` on a capsule and a lander of your own, `resources.rcs` of a craft in orbit

## v154 — OV-F2b how tanks are built: `parts.wall` and `parts.dome`; a recorded configuration has `wall` and `dome` only when they are not the usual ones. Engines kept their ids, but have their true figures, so a saved rocket may be stronger or weaker than it was

## v153 — the days of a crew in space (OV-X6)

`resources.from` of a craft in orbit: {n: day}, when the n-th person came aboard, for those who joined its crew later. `resources.spent` now goes with the crew when it moves to another craft, and the days docked at a station are added to it.

## v152 — low orbits decay (OV-P4d-4)

A craft in orbit may have `hold: false` (it is let sink) and `told` (what was said of it). A station may have `high`, its height in km when it is not 400, and `sank`, how far it was warned about. `lastDebrief.fell` also holds the last stage of a flight that reached orbit, with `last`.

## v151 — how the first stage comes back (OV-E7b)

`landBy` {by, keep} on the company, in an order's `spec`, in a saved design and in a hardware `config`; null is what it was. A hull has `cameBack` once its first stage did or did not make it. A flight's `ctx.stageHome` says what its first stage did, and an item of `lastDebrief.fell` may have `home`, its part of the flight record.

## v150: what a rocket dropped (OV-E7a)

- `lastDebrief.fell` {night, spin, vehicle, list}: where each stage, strap-on, half of the cover and escape tower was let go on the last flight, and what the rocket looked like. What became of it is worked out from that. Missing on older flights.

## v149: slowing down in the air to stay (OV-E6b)

- `free.brake`: a ship of your own carries a brake shield; in orbit that is `resources.brake` {wide, kg}. Without it, it slows down with its engine.
- A trip through the air has `ctx.moon.what.skim` (the ship as the air meets it), the moment `dip`, and a leg that begins where it comes out, with `skim` {b, B, t0, s, far, hand}. `redo` is the second at which the rest of the trip is worked out again after flying it by hand.
- A flight already under way that was to brake in the air goes on as it was planned.

## v148: down through the air of another world (OV-E6a)

- A lander's figures (`landers[].k`) may have `fast` (made with Precision Entry known: its engine burns into a supersonic wind) and `crew` (people are aboard, who cannot bear more than 15 g). A lander already under way has neither.

## v147: a lander in air bags (OV-E5b)

- `free.land.bags` and `bags` in a lander's figures (`landers[].k`): it comes down in air bags in place of on its legs. Missing: on its legs, as always.
- A lander that came down so keeps `bagK` (its figures, for the picture of the flat bags) and `tip` (how it lay before it was turned upright) in `state.landed`.

## v146: meeting the water and the ground (OV-E5)

A staff record may carry `hurtUntil` (day) and `hurtWhy`: an astronaut who came down hard is off duty until then. A capsule design may carry `bags` (air bags for land) and `right: false` (no righting balloons). Absent is what it always was.

## v145: the way down by hand (OV-E4)

`state.homeHand`: the player flies the next way down (absent: the autopilot does). While a craft falls, its `path` may carry `hand` (orders `[second, what, more]`, see `src/home-hand.js`) and `aim` {lat, lon, land}, where whoever fetches it waits. A mission whose way home is flown has the launch decision `home`. Absent, everything is as it was.

## v144: shields, parachutes and landing motors of your choice (OV-E3)

A capsule design may carry `kind` (of shield), `cloth`, `drogue: false` and `soft` (m/s of landing motors); absent is what it always was. `free.land.gear` is nothing, `true` (the standard set) or `{kind, thick, wide, cloth, chute}`. `free.back` and, in orbit, `resources.back` {wide, thick, chute, kg} are what brings a ship home that has nobody aboard.

## v143: what a craft lost on a pass through the air (OV-E2)

`vehicleSnapshot.ship.lost` of a craft in orbit: the pieces of `HEAT_PIECES` that burned or tore off, or `rest` for everything behind a heat shield. The picture, the radio and the tanks go by it. Absent: whole.

## v142

OV-X7g, the seas of Titan. A lander in `landed` that came down in liquid keeps `wet`: 'float' or 'stand'. Titan's land near the poles has changed, so what stood there is put on the ground, or the liquid, as it is now (`groundSettle`).

## v141

OV-G5, legs on a key. A lander or a Moon or Mars flight may keep `legState` {t, k, to, stuck}: how far folded (1 in, 0 out) at second t, and which way they go. One in `landed` keeps `fold` when it came down with its legs not out.

## v140

OV-X7f, science and records from standing landers. One in `landed` keeps `worth` (all it can still learn there, fixed at the first look), `sci` (what it sent home) and `seen` (the second up to which that was counted). `standing` holds the records: id -> {abs, name, body}.

## v139

OV-X7d, heat, cold and pressure. One that stands in `landed` keeps `sec` (the second it landed) and, after a hard landing, `hurt`. How warm and how worn it is follows from those and is not stored. One from an older save has no `sec`: it keeps the end it was given, and its panel shows no wear.

## v138

OV-X7e, step 4. Nothing new is stored. The Moon, Mars and Mercury have their measured heights, so a lander that stands there is put on the ground as it is now when a save is loaded (`groundSettle`).

## v137

OV-X7e, real ground. One that stands in `landed` keeps `high` (metres over the smooth ball), `rest` (its front and its top as east, north, up), `tilt` and `slid`. `from` of a lander under way may hold `base` (the height of the ground it is to land on), `body` (it is touching down at this moment, touch.js), `way`, and for an upper half `top`, `ground0` and `rest`. The hills themselves are worked out from where they are and never saved. Older landers have none of these and stand upright on the smooth ball. OV-X7c adds, optional: `ctx.moon.walked[].feet` and `ctx.moon.soil`. Step 3 adds, also in `from` and all optional: `pad` {lat, lon}, the spot the player chose, and `lit` and `last`, how far its landing had got.

## v136

OV-X7b, up again. `free.land` and `resources.lander` may hold `up` {eng, prop}, an upper half with its own engine, and `seats`, a crew. A lander in `landers` keeps `rec` (its ship's flight), `crew` {id, seats}, `until` (when their supplies end) and, on the way up, `rise` {t0, low}. One that stands in `landed` keeps `rec`, `crew`, `up` (what its upper half can do), `lift` (when it is to go), then `gone` and `back`. `ctx.moon.walked` lists where the crew of a flight has stood. Older saves need no change.

## v135

OV-X7a, a lander of your own. `free.land` and a craft's `resources.lander` hold what a ship carries. `landers` are the ones on their way: {id, body, k, from, burns, site}; the way down is worked out from `from`, never stored. `landed` are the ones that stand: {body, at, grade, until, why, over}. `landSeq` numbers them. Older saves need no change.

## v131

OV-X2c and OV-P4d-3: refuelling in orbit and space walks. `free.go.fill` (t in the tanks at launch, missing when full; `prop` is what they hold), `free.aim` may be `with:` and the id of a craft whose orbit it goes up into, `guests` on an orbit asset and in a station visitor's `kept` (ids of people of another crew who came aboard), and `state.walks` {line, jet}, how many space walks there were. A walk or pumping under way is never saved.

## v130

OV-X2b, a craft in orbit goes to a planet by itself. In a record of `kind:'own'`, `ctx.moon` may have `to` ('mars', 'belt', 'jupiter' or 'saturn'), `at` (when it gets there) and `last` (the last good day for a crew to start home, 0 for none);
its `what` then also has `to`, `kind`, `trip` (as `trips.js`) and `air` (it brakes in the air there), and the asset's `bodyId` is that world. `free.aim` may name one of these worlds. Older saves need no change.

## v129

OV-X2a, a craft in orbit goes somewhere by itself. `activeFlights` may hold records of `kind:'own'`: `craft` is the id of the orbit asset it is, and there is no `txn`.
Its `ctx.moon` has `own` {can, dry, ve, airEnd}, `what` (the plan: way, stay, home, stayFor, days), `open` (it stays until told otherwise) and `told`. The asset itself stays in `orbitAssets`
with `bodyId:'moon'` and `resources.deep` 1. A launch without a mission may have `free.aim` ('home' or 'moon'): which way its orbit lies. Older saves need no change.

## v128 — OV-X1 a launch without a mission: a job in `contractOffers` with `free` {go, seats, days}, the counter `freeSeq`, and in the `resources` of such a craft `dry`, `ve`, `tank`, `eng`, `seats`, `air` (days left), `spent` (days used). Older saves have none

## v127 — OV-W4c-3b: the landing on Mars. ctx.moon of a Mars landing has `site` (a key of MARS_AT) and two more moments, `part` and `up`, besides `down` and `climb`. state.marsSites lists what stands on Mars: {id, site, name, abs, crew, design}. A Mars flight from an older save has no `site`: its landing is only told of, as before.

## v126 — OV-W4c-3a: a Mars flight by hand. ctx.moon of a Mars flight has the fields of a Moon flight flown by hand (fuel, spare, tr, given, bad, live), `what` (the job as it set out) and `at` (when it was to arrive). A Mars flight from an older save has none of these and stays with its autopilot.

## v125 — OV-W4c-2b real trips beyond Mars

`ctx.moon.to` may be `belt`, `jupiter` or `saturn`, and so may `b` of its `legs`. `turn` is on the orbit there. A flight to one of them that left before this comes home as it did then.

## v124 — OV-W4c-2a trips planned beyond Mars

A trip (`committedWindow.trip`, `rec.trip`, `m.trip`) may have `to`: `belt`, `jupiter` or `saturn`. None means Mars, so older trips need no change. The Belt, Jupiter, Saturn and Titan jobs now have launch windows; a rocket already built for one waits until a launch day is chosen.

## v123 — OV-W4c-1 a real trip to Mars

A Mars flight under way keeps `ctx.moon`, as a Moon flight does, with `to:'mars'`. Its `legs` may have `b` of `sun` or `mars`, and an orbit round Mars has `turn`: `{n, node, axis}`, how fast the orbit turns. New moments in `ev`: `lift`, `down` and `climb`. `ctx.moon.rec.trip` is the planned trip. A Mars flight that left before this comes home as it did then.

## v121 — OV-W5c how the lander comes out

`parts.release` is the choice for a robot lander: `spin` or `jets`; missing means springs. It travels in every order's `parts` and in `hardwareConfig().release`. A Moon flight keeps `ctx.moon.release` (`springs`, `spin`, `jets` or `pull`), `bot`, `seat` and `side` (metres from the ship to its lander), and a crewed one the moment `pull` in `ctx.moon.ev`, with `hand` when the player docked. `flight.ship` gained `rel` and `last` (the last rocket stage, seen behind the ship). A flight without them shows its lander on the nose from the start, as before.

## v120 — OV-W5b fairings with a real size

`parts.size` is the fairing's size: `{d, l, nose, id}`, metres across, metres of straight part, `ogive`, `cone` or `blunt`, and the ready size it is (`COVER_SIZES` in `src/fairing.js`; no `id` means made to order). Missing means it follows the rocket, as before. It travels in every order's `parts` and, for a flown design, in `hardwareConfig().size`.

## v119 — OV-W5a your own craft on screen

`ship` on each mission flight in `activeFlights`, on `vehicleSnapshot` of an orbit asset and on `kept` of a docked station visitor: how the craft looks, taken from the order it left with (`shipDesign()` in `src/ship.js`). Null means it left before this version and is drawn as the stock craft. No migration.

## v118 — OV-W4b-2 the landing in the same world

`ctx.moon` also has `place` and `spot` (where it lands), `notPlace` (the place it would have been, had it been day there), `days` (the planned length), `ground` (days the lander stays), `design` and `spec` (the lander it carries),
`down` (it landed and stands there) and `kept` (written down once). `state.moonSites` is a list of what stands on the Moon: `id`, `place`, `spot`, `name`, `abs`, `crew`, `stays` (all of it, not just the lower half) and `design`.
A flight without `place` is from before and lands as it did.

## v117 — OV-W4b a Moon flight by hand

`ctx.moon` also has `fuel` (m/s left in the tanks), `spare` (what the design had over), `over` (how much of that hand flying has used), `day`, `tr` (the engine),
`given` (the result settled at launch), `bad` and `stopAt` (which burn, or second, its fault waits for), and `live` with `used`: a burn by hand was under way when it was saved, and the rest is worked out on loading.
`lost` and `short` say that the job, or the way home, is out of reach. A flight without `fuel` is from before and stays with its autopilot.

## v116 — OV-W4 a real trip to the Moon

A flight to the Moon is kept in `activeFlights` like a long cruise, with its real path in `ctx.moon`:
`legs` ({t,b,p,v}: free flight round body b from second t), `ev` (its moments: burns, landing, home), `home`,
`stop` (when a fault settled at launch shows itself), `call` (whether the game calls the player) and `ops`
(what the flight has collected so far, such as its landing). A flight saved at the landing is `launchTxn` as before.

## v115 — OV-P4d-2 docking by hand

An orbiting craft may be `bent`: its docking port was hit too hard and cannot be used again.
A craft that flew to a station itself carries `kept` `{name, resources}` in `dockedVisitors`, given back when it leaves.

## v114 — OV-P4d craft in orbit

An orbiting craft may carry `path` `{t, p, v}`: where it was and how fast, at `t` seconds (days times 86,400 plus `orbitSec`). Null means the orbit its record speaks of.
`orbitSec` is the time of day, for flying in orbit.

## v113 — OV-P4b the capsule

`capsule` is null for the stock capsule, or `{shield, chute, brake, lift}`: kg of heat shield on each m², m² of parachute, m/s of braking motor, and whether it steers with lift.
An order freezes its own in `spec.capsule`, a flight in `ctx.capsule`, and a saved design keeps it too.

## v112 — OV-C7.4 complete the career

`look` is `{met, due, kept}`: `met` maps an ambition's id (or `standing`, for a company that stands on its own) to the day it was met, `due` is `[{k, id}]` waiting to be shown,
and `kept` is look backs, each a plain record that is never changed. A year in `ledger.years` also holds `grant`, the government funding inside its `running` total; a year summed up
before this has none, so its funding counts as own work. Past companies are separate records in IndexedDB (`career:<career id>`, kind `career`), holding the whole save. A v111 save
whose current ambition is already met gets that screen at the end of the month.

## v111 — OV-C7.3 the operating cycle

On each facility: `from` (the outpost that feeds it; absent is Earth), `ration` (short rations), `tank` (tonnes made there and kept), `restart` (the day a crew lands to open it
again), `closed` (the day it was mothballed), `lineWas` (it was kept supplied before), `lineBroke` (told once that a ship could not be paid). `held` (`[{id, site, name, customer,
pay, until}]`) is customers' cargo that waits at a closed outpost. A flight's `ctx.localFuel` (`{site, tons}`) is fuel set aside for its way home. Offers for the Moon carry `site`.
Several `logistics` flights may head for the same outpost. A v110 save opens with empty tanks, and far bases get their first extra ships in the month after.

## v110 — OV-B7 outpost tenants

`leases` (`{tenant: {site, q, rate, since, until, due, got, short, weak, times, paid, last}}`), `leaseAway` (`{tenant: month they will talk again}`) and `leaseTold`
(`{tenant: true}`, offer already announced). Missing reads as no tenants. (The unmerged November work also had outpost leases, as passive contracts under v78; that format is not read.)

## v109 — OV-B6 how long crews stay, refits, first modules

On each facility: `tour` (months a crew stays, 12 if unset), `aboard` (months the crew of the day has been there), `tired` (told once), `crewSince` (`{astronaut: month}`),
`refit` (`{i, from, design, name, start, abs, cost}`). `ownModules[id].site` marks a refitted module, which stands at that outpost only. `coreFor` (`{facility: design}`)
is the first module picked before founding. `crewHome` (`{astronaut: {months, abs}}`) is the wear an astronaut brought home. `modDraft` gained `at` and `of`.
A design made in v108 has no meals, exercise or washing on record, so its crew tires early until it is refitted.

## v108 — OV-B5 modules you design, and named parts that wear

`ownModules` (`{own_N: {design, stats, prod, gear, ...}}`, frozen as built), `modSeq`, `modDraft` (the unsaved design).
On each facility: `gear` (`[{id, parts: [[{left, told}]]}]`, alongside `moduleList`), `spares`, `sparesDue`, `keepSpares`, `selfMend`, `mends`,
`thin` (months of bad air), `empty` (`{abs, why}`, nobody aboard), `boats`, `boatsUsed`. `condition` and `maintenanceEnabled` are gone.

## v107 — OV-B3 satellites and probes you build

`state.crafts` (one design for each job, by `craftKey`), `state.craftNow` (the design frozen with the loaded rocket), `state.craftUp` (what is working up there), `state.probes` (how often each world was visited), `craftSeq`, `probeSeq`; an order's `spec.craft` is `{key, design}` or null.

## v106 — what parts are made of

`state.outside`, `state.lander` and `state.robot` may carry `mat`: `alloy`, `composite` or `carbon`. Absent is plain metal. A hull record gains `back`, what its parts for the return do (`{fitted, high, care, topple}`, or null), and `spared`, the flights of wear they have saved so far.

## v105 — the outside of the rocket

`state.outside` and `spec.outside` are null for the rocket as it always was, or `{parts:[{uid, def, st, a, y, n, k}]}`: stage (0 is the bottom), angle in degrees, height as a share of that stage's tank, copies round the hull, and size (1 fits the stage). An empty list is a rocket with everything taken off, old fins included. Saved designs and vehicle families carry it with their stages.

## v104 — the lander you build

`state.lander` and `spec.lander` are null for the stock lander, or `{base, cabin, stay, parts:[{uid, def, on, a, y, n}]}`; `stay` is days on the surface, 2 if absent. `state.robot` and `spec.robot` are the same for Lunar Sample Return's robot lander (4 days if absent), flown when `state.architectures.sample_return` is `lander`. A landing's `env` gains `build`: what the design does (`landerFacts`) and the design itself. A touchdown gains `why`, `work` and `own`.

## v103 — The Knock

`state.knocks` lists every warning: `{who, day, sub, inv, hull, mission, answer, found}`. An investigation whose risk was accepted gains `sense`, the number that settles whether an engineer speaks up, and `knock`, `'said'` or `'none'` once settled.

## v102 — The Quiet One

`state.quiet` is null until the engineer is answered, then `{said, who}`, with `{plate, left, aboard, launched, listening, heard}` if the answer was yes. `spec.rider` and `state.rider` are the tonnes of probe aboard one rocket.

## v101 — places to land

`state.landing` is `{hand, flown, rims, auto}`. `flown` counts settled landings and picks the next place; `rims` replaces `rim` and holds the places whose bonus spot was landed on softly by hand. A landing's `env` and `state.lastDebrief.landing` gain `place`; without one it is Tranquility.

## v100 — OV-F3 landing from the cockpit

An order in `launchTxn.decision.data.cmds` is `[step, throttle %, lean ahead, lean right]`; the fourth number is missing in v99 landings and reads as 0. `state.lastDebrief.landing` gains `z`, metres right of the centre line.

## v99 — OV-F3 fly the landing

`state.landing` is `{hand, rim, auto}`: soft landings by hand, whether one was on the rim, and who flies by default (null asks; `plain` or `rim`). While a landing waits or is under way, `launchTxn.decision` has kind `landing` and `data` `{env, ops, started, cmds, n}`: the lander, the settlement so far, the orders given and the step reached. The same orders are kept in localStorage under `ov_landing` between saves. `state.lastDebrief.landing` is null or how it ended (`grade`, `zone`, speeds, tilt, `left`, `byHand`).

## v98 — OV-F2 engine cutoff and the cause of a failure

A finished rocket's `spec.cutoff` is null (run dry) or seconds after liftoff; `state.cutoff` holds it while that rocket's spec is loaded. A flight's `outcome` gains `flown` (the command, the timer and engine errors, any fault, and the distance each one moved the landing; launch-day flights below orbit only) and, on a failure, `fault` (`part`, `reads`, `t`). `state.lastDebrief.flown` repeats `flown`. `state.flawPart` names the flawed part per system and is never shown. An investigation gains `reads`, `sound` (parts already checked) and `fixed`. Older saves have none of these: their investigations offer no single-part repair.

## v97 — OV-F1 honest flights

`state.lastDebrief.lost` is null or `{t, altitudeKm, distanceKm, speedMps}`, where a rocket was lost in the climb. A flight's `outcome` gains `shown` (`rel` and `phases`: the odds the player was given, without any hidden flaw) and, if it ended in the climb, the same `lost`. Older flights have neither: they show the odds they rolled at, and no place.

## v96 — OV-C6.4 front pages and the year in review

Entries in `state.frontPages` can carry `key` (a flight's id), `day` (when it ended), `facts` (a list of [label, text], written once) and `about` ([kind, id], for pages about a rival). `state.annals` gains one entry of type `review` a year, dated 31 December, whose `note` lists each objective as Met, Missed or Not counted. Older pages and years have none of these and show less.

## v95 — OV-C6.3 a failure and the attempt after it

Entries in `state.flightLog` can carry `built` (the hardware as it flew, in `hardwareConfig` form), `paint`, `phase` (where it failed), `lessons` (a list of `{day, why, flaw}`: what an investigation concluded) and `back` (`{of, changed, lesson, held}`: the failed flight this one follows, how the rocket differed and what was known at lift-off, and whether the part worked; `held` is null when that part was never reached). A flight that neither fell short nor followed a failure drops `built` and `paint` when it lands. `state.lastDebrief` gains `flight`. Older failures have none of these and are shown without a picture.

## v94 — OV-C6.1 the company record

Entries in `state.annals` can carry `day`, `type`, `key` (a flight's id), `about` (a list of [kind, id, name, part played]), `note`, `first` and `joined`. Empty fields are left out. Older entries have none of them and show as plain lines. The limit rose from 1,200 to 2,000 entries.

## v93 — OV-C5.5 how the clock and pages are used

Adds `state.career.use`: `{runs, straight, pages, same}`: times the clock was moved, times straight on with nothing done, pages opened, and pages that looked as they had last time. Missing in older saves until the clock next moves. Nothing in the simulation reads it.

## v92 — OV-C5.6 the trip to Mars

Adds `trip` to `state.committedWindow` and to each Mars flight in `state.activeFlights`: `{abs, out, wait, back, days, leave, stop, home, need}`, days and m/s. Stored windows in `state.windows` for Mars jobs also carry `trip` and `terms`, what they were worked out for.
Loading an older save clears stored windows and an already chosen Mars window, because the planets moved to where they really were. A flight already under way without a trip still finishes.

## v91 — OV-C5.4 when rivals really did things

Adds `state.rivalDates`: `{'rival|first name': month}`, the month a rival first was claimed. Missing entries fall back to the first's historical year (`rivalClaimAbs`).

## v90 — OV-C5.3 broken promises

Adds `state.contractCancels`: for each service contract, how many times its customer has cancelled since a contract last ran its full term. A missed promise in `state.clients` also keeps `billed`, what the customer charged for it.

Adds `state.rescue` (null until the first stage starts): stages done, the work under way, whether the service is on call and since when, when the tugs are ready again, the last saves and the total spent. A site relieved by it keeps `reliefAt`. Network agreements use the existing contract records under their own ids.

## v89 — OV-C5.1 career checkpoints

Adds `state.career`: `{id, since, joined, start, money, changes, ms, redone, note, marsSince, marks}`. `ms` is active play on this line of saves; `redone` is play undone by loading an older save. `start` is
`{difficulty, custom, ironman}` and `changes` lists later settings with their day and time. `marks[id]` has `day`, `ms`, `redone`, `note`, `settings` and the company's figures; a point reached before v89 is
`{untimed:true, day}`. The browser also keeps the last 12 careers in `localStorage.ov_careers`.

## v88 — OV-C4.5 the standing order

Adds `state.delegation`, one standing order or null: `{contract, term, fam, rev, spec, subs, limits:{spend, reserve, odds, policy, until}, status, agreed, known, jobs, stop, seen, flying, bench}`.
`spec` is the frozen rocket and `subs` the subsystems it carries. `status` is `on`, `paused`, `stopped` or `ended`. `known` lists the open faults the player has accepted. `jobs` has one
`{offer, seq, order, hull, closed}` per delivery. `seen` is what the last full check saw, so a reload checks on the same days. `flying` and `bench` hold the rocket and the player's own bench while a
delegated launch is open.

## v87 — OV-C4.4 production runs

An order gains `serial` (reserved when placed, so cancelled ones leave gaps), `config` (its hardware), `refit` (the recovered rocket promised to it), `stock` (yard parts it took:
`{engines, parts, enginesTested, partsTested, total, credit, saveDays}`), `run` (`{id, n, of}`), `load` (its share of the bay load) and `siteFactor` (the part of its price that belongs to
the job's site). Its `spec` gains `fitted` (`{refit, reflown, wear, tested}`). Status can be `paused`. `missionId` can be empty: a spare. `materials[*].stock` and `.avgCost` are gone; a
stockpile in an older save is refunded at cost on load.

## v86 — A stand fix belongs to its engine (OV-C4.3)

Adds `state.staticFixEng`: the engine whose fault was fixed on the stand, or null. `staticFixBonus` now helps only a launch that carries it, and is spent at
liftoff instead of on the next success. A fix from an older save has no engine and helps the next launch, as before.

## v85 — The fleet registry (OV-C4.1)

Adds `state.flightLog`: one record per flight, `{id, hull, fam, rev, missionId, name, up, down, kind, sub, event, odds, crew, lead, policy, test,
rehearsed, bill, tests, inquiry, paid, sponsored}`, opened at liftoff and closed once at settlement (`kind` is null until then). A family gains
`revisions:[{n, born, config}]` and `cancelled` (money lost on orders cancelled mid-build). A hull gains `builds:[{day, order, cost, rev, mission,
flight}]`, and `config` when it belongs to no family. An investigation gains `flight`. Older saves load; what they lack is shown as not recorded.

## v84 — More customers with a record (OV-C3.3)

Adds `state.siteClients`: archetype kind → `{since, done, failed, paid, last:[{id, d, kind, hull, paid}]}` for station and base customers,
with the newest eight flights. Missing reads as no record. `state.clients` may now also hold `sat_comms` and `sat_imaging`; a contract
already running starts its record when the save is loaded.

## v83 — Advanced-part qualification (comprehensive evaluation follow-up #5)

Adds `state.partHeritage` (`'slot:id'` → successful flights, capped at 6) for advanced parts: Al-Li and composite tanks,
digital fly-by-wire. Missing reads as 0. Part options no longer carry a flat reliability number.
Also (same day, station tiers): facility records may carry `tierBest`, the highest tier whose reputation has been paid; missing reads as 1.
Builds of `main` between December 22, 2026 and the redesign merge called this v78.

## v82 — Customer records (OV-C3.2)

`state.clients[contractId]` holds `since`, `waived` (signings that did not lower the fee) and `terms`. Each term keeps
its signing terms, `outcome` and `promises`; each promise keeps its offer id, due day, fee, status, attempts, hull and
what was paid. A contract already running in an older save starts its record on the day it is loaded.

## v81 — Company ledger (OV-C3.1)

`state.ledger` holds `entries` (dated one-off payments: month, day, amount, kind, label, balance after, optional `ref`),
`months` (the last 24 closed months: opening and closing cash, totals by kind, the forecast made on the first day, and
what changed), `years` (older months summed by group) and `cur`, the open month. A save without one starts its books on
the day it is loaded.

## v80 — Dismissed recommendation (OV-C2.4)

`state.onboarding.nextDismissed` holds the key of the recommendation the player dismissed (`nextActionKey`) instead of
`true`, so different advice can appear again. An older `true` matches no key and shows the card once more.

## v79 — Family hardware configurations (OV-C1.4)

Each `state.vehicles[]` record gains `config`, the canonical hardware registered (`hardwareConfig`), and its `spec` now
holds the full bench design (strap-ons, structure, recovery and power were missing). `state.retiredVehicles` keeps
retired family records. `state.flownArchs` maps each architecture already launched to true, so the maiden premium is
paid once. A flight's launch context gains `maiden`, frozen at liftoff.
Older families have no `config` and are read from their stored `spec`. One that flew with strap-ons, non-default
structure, in-space modules or crew will read as changed and can be registered again as a derivative.

## v78 — Playback and decisions (OV-C1.3)

`state.randomState` holds the 32-bit campaign random cursor. New campaigns and
older saves without a cursor get a fresh seed. Resuming a saved decision keeps
its stored rolls and the next campaign draw. Visuals and sound use their own
draws. Optional `noticePending` on a mandate or crisis defers its notification
during a flight. Annual objectives use the existing `review.pending` field.

## v77 — Early-program learning (comprehensive evaluation, P1)

Adds `state.earlyLessons` (0–3): failed flights a company with fewer than five successes has learned from; each stack adds
+4% to the next flight's reliability and the next success clears them. Missing reads as 0.
Also adds `state.lastAttemptCost` (missionId → $M build+fly estimate recorded when a build is queued; the advisor's
"Earn first" step reads it) and `fs.tierSeen` on surface-base facility records (the highest base tier announced, so a
promotion is logged once), and `state.loanBalance` (bridge-loan principal ×1.35 still owed; the monthly service pays it
down and stops at zero). All read as absent/empty when missing; service with no balance stays perpetual.

## v76 — Failure investigations (decision-loop Phase 2)

Adds `state.investigations[]` (id, mission, subsystem, outcome kind, cost basis, displayed flaw estimate,
finding, status/closedWhy, running program with its `doneAbs`) and `state.invSeq`; the hidden
`state.flaws` (subsystem → true: a design flaw, hazard ×FLAW_MULT until redesigned), the player's
`state.flawBelief` (subsystem → estimated P(flaw), what displayed odds price in), `state.subsysTrim`
(permanent redesign multipliers) and `state.subsysTest` (integrated-test credits: mult + flights left).
`lastDebrief.invId` links a debrief to its investigation. Removes the P3 inquiry: `state.inquiryCredit` and
the `inquiry` administrative-foreground kind are gone. Save compatibility was not preserved by design
(owner directive); load defaults supply the new fields.

## v75 — Post-flight debrief (one-more-launch pass)

Adds `state.lastDebrief` (null until the first flight settles): the last flight's outcome, governing
subsystem and phase, the reliability it flew at, any close call, its payout/rep/science, the missions it
opened, and a `dismissed` flag. Older saves load without it and simply show no card until the next flight.

## v74 — Astronaut training pipeline (spine step 8)

Adds `trainedAbs` (absolute day) to astronaut records in `state.staff`, set on hire to
`ASTRO_TRAIN_MONTHS` ahead. A crewed flight needs an astronaut past that day. Records without it
(earlier hires) are flight-ready.

## v73 — Annual Review (spine step 7)

Adds `state.review` (`{year, snap, last, graded, offered, chosen, pending}`) and two counters,
`state.serviceDelivered` and `state.procDelivered`, used to judge yearly objectives by delta.

## v72 — Rivals on the world clock (spine step 6)

Adds `state.rivalLead` — the most years the frontier era has led the calendar; rivals run on `state.year + rivalLead`.

## v71 — Service contracts (spine step 5a)

Service-type standing contracts (`PASSIVE_CONTRACT_DEFS[].service`) record `service:true, seq, dueIn, flown, missed`
on their `state.passiveContracts` entry, and post procedural offers carrying `service:{contractId, seq}` into
`state.contractOffers`. Licensing/doctrine contracts are unchanged.

## v70 — Launch commit policy (spine step 3)

Adds `state.launchPolicy` — `'manual' | 'cautious' | 'nominal' | 'bold'` (new games: `'nominal'`). The standing
answer to weather holds, live calls, deep-space reserve calls and the orbit plan; anomalies always ask.

## v69 — Re-flight saturation (spine step 2)

Adds `state.reflights` — `{missionId: [absMonth, ...]}`, the months of recent paid re-flights of completed
milestones, pruned to the last `REFLIGHT_MEMORY_MONTHS`. Drives `reflightPayoutFrac()`: 40% for the first
re-flight, 10 points less for each further one in memory, floor 10%.

## v68 — Orbit-asset schema v2

Satellite kind + health field (#116-A).

## v67 — Docking presentation history

Adds `state.dockingPresentation.successful`, used only to distinguish the first-docking ceremony from proven routine playback. Docking reliability, resource costs and settlement authority are unchanged.

The entries below predate this directive, so nearly all of them describe the older additive-only
pattern: new fields read through `||` / falsy guards so a pre-bump save loaded unchanged, with an
explicit `migrate*()` only where a value had to be *transformed* rather than defaulted (e.g.
`migrateWindowsToDays`, `migrateEraSeen`, `migrateEphemerisWindows`). That existing code is not to be
stripped out wholesale — much of it now doubles as ordinary defensive coding against malformed state.

When bumping `SAVE_VERSION`, add an entry at the top of the list below.

---

## v66 — Docking D4 persistent operations and services

Adds a durable command-and-receipt ledger for spacecraft that already exist in orbit:

- `state.orbitOps[]` records exact actor/target identities and ports, operation phase, services, source dock, immutable request identity, payload, and exactly-once receipts. `state.orbitOpSeq` supplies stable operation ids.
- Existing craft can reserve both ports for stationkeeping, wave off, retry from wave-off or soft capture, then establish reciprocal soft-capture or hard-dock links. Each approach consumes a recorded 25 m/s rendezvous increment; reload and repeated requests cannot spend it twice.
- Hard-docked craft can undock and free only their shared interfaces. Free craft can relocate between supported orbit bands or return, recovering capsules/recovery-fitted hulls and disposing of other hardware without duplicating hull ownership.
- Named crew, defined numeric cargo, and propellant cross-feed only across a reciprocal hard dock with the matching shared service. Station visitors can exchange named crew with their host, LEO depot stock can refuel a fuel-capable craft, and power/data servicing writes a durable hook for later satellite/tug systems.
- Fleet Registry operation consoles expose rendezvous phase control, transfers, refueling, relocation, return, and station-visitor crew management from the same canonical state.

## v65 — Docking D3 persistent orbit assets

Adds durable spacecraft that survive between launches:

- `state.orbitAssets[]` is the single owner for free, reserved, soft-captured, or vehicle-docked capsules, pods, tugs, and targets. Each record carries an exact hull, orbit, frozen vehicle snapshot, docking interfaces, crew/cargo/resources, and any reciprocal link.
- `state.orbitAssetSeq` and `state.orbitMissionSeq` provide stable asset and player-created deployment/rendezvous identities.
- Hull lifecycle status `in-orbit` is valid only when exactly one orbit asset owns that hull. Lifecycle auditing rejects missing/duplicate owners, malformed reservations, non-reciprocal links, and dock operations that own no physical interface.
- A pending later-launch rendezvous stores its reservation on the target asset and exact target port. Hard dock replaces that reservation atomically with reciprocal `dockedTo` and operation records on both assets; failure, cancellation, or target removal releases it deterministically.
- Station-local D2 visitors may undock into `orbitAssets[]` without copying their hull. Fleet Registry, Outliner, and Solar Map state are derived from the same collection.

## v64 — Docking D2 station visits

Adds persisted capsule/pod visits to orbital stations:

- `state.stationVisitSeq` provides stable identities for player-created crew-rotation and resupply missions.
- Orbital facility records may carry `visitingBerths`, `dockReservations`, and `dockedVisitors`. These are separate from permanent `moduleList` capacity: the core Habitat supplies one visiting berth and each Docking Node supplies two.
- Reservations bind one mission operation to one exact berth. A successful hard dock records an immutable transfer receipt and either releases the berth for same-mission return or leaves a visitor as its durable owner.
- Hull lifecycle status `docked` is owned by exactly one persisted station visitor; lifecycle auditing rejects duplicate, missing, or mismatched berth/hull ownership.

## v63 — Gate 3 economic continuity

Adds persisted insolvency and Program Reorganization continuity:

- `state.campaignRules` — immutable campaign-creation rules. Its `ironman`
  member defaults to Standard (`false`) for missing development state; Ironman
  suppresses Program Reorganization and permits permanent insolvency after
  optional credit.
- `state.insolvencySeq`, `state.insolvency`, and `state.lastInsolvency` —
  monotonic insolvency identity, the active offer/reorganization owner, and the
  most recently resolved compact record.
- `state.reorganizationSeq`, `state.reorganizationAttempts`,
  `state.reorganizationSuccesses`, `state.reorganization`, and
  `state.lastReorganization` — monotonic cycle identity and counters, the live
  360-day narrow-clock owner with exact sponsored mission/design/order/hull,
  quote, restricted escrow and receipts, and the most recently closed compact
  cycle. Every non-success closes the current cycle; retry creates a fresh id,
  fresh 360-day stand-down, fresh penalties, and fresh exact article/escrow.
- `state.legacyPenalty` — cumulative explicit legacy deduction (`10` per
  accepted cycle), scored without rewriting unrelated history.
- `state.debtRenegotiated` — one-way campaign flag. The first accepted cycle
  sets `loanInterest=round2(old*0.5)`; replay, reload, and later cycles cannot
  reduce it again. Existing bailout-use history is preserved.
- `state.operatingSupport` — null or a separate 90-day restricted operating
  ledger. It stores the success-time recurring-economy snapshot, monthly cap,
  remaining three-month authorization, amount paid, daily accrual receipts
  grouped into three 30-day periods, a consistency fingerprint, and closure
  reason. Each of 90 elapsed days pays at most the lesser of one-thirtieth of
  live recurring burn, one-thirtieth of the snapshot cap, and remaining authorization. Unspent
  authorization is never available Capital and cannot directly pay one-time
  purchases; only a receipted monthly reimbursement enters Capital. A new
  reorganization closes active support with `new-reorganization` before
  suspension starts.

Division capitalization adds no persisted field: it is derived from
`skill > DIV_SKILL0`. Project experience and morale at or below the baseline do
not create division opex; the first explicit training crosses the predicate and
activates one `$0.25M/month` charge.

Deferred flights retain their existing Gate 2 ownership and dates. The narrow
administrative clock stops at a due arrival; logistics settles normally, while
a mission acquires Gate 2 foreground/UI/transaction ownership. Administration
resumes after that owner releases. No arrival/deadline is frozen or shifted,
and v63 creates no second flight owner or rerolled outcome.

## v62 — Gate 2 resumable launch transactions

Adds the single foreground `launchTxn`, durable request receipts, exact mission,
hull, quote, capability, decision, outcome, and effect snapshots, plus transaction
ownership on deferred flights. Launch decisions resume from JSON state after reload
and settlement receipts make repeated delivery a no-op. Pre-v62 saves captured with
an in-progress launch or mission flight are rejected: development builds do not
fabricate missing hull ownership, random results, or flight history. Ordinary v61
lifecycle records are remapped through the schema-2 factories.

## v61 — Gate 1 canonical campaign and lifecycle schema

Adds the explicit campaign `schemaId`, canonical empty `annals` and `launchTxn`
slots, JSON-safe lifecycle records, and one fresh-state/default authority. The
transaction slot is deliberately `null`: Gate 1 defines its serializable shape,
while Gate 2 alone may create, resume, settle, or roll back live launch
transactions. Version 60 payloads remain best-effort compatible through additive
defaults; schema mismatches and future save versions are rejected before the
incoming payload or live campaign is mutated. A v60 order that lacks the newly
canonical physical snapshot fields freezes them once from that save's current
Bench/defaults; historical per-order values are intentionally not invented.

## v60 — Tier 3.2 persistent history archive

Adds `state.annals`, the compact campaign-wide archive of significant events.
No retroactive reconstruction is attempted; a save without the field records
forward from an empty archive.

## v59 — Tier 1.3 third Chronicle bookend

Adds `state.eraScored3` for the 2060 Chronicle bookend. It is additive and reads
false until the campaign crosses the scoring year.

## v58 — E4.4 persistent launch-vehicle hull registry

Additive serial-numbered hulls and flight history; existing hangar entries are backfilled, never historical flights invented.

## v57 — E4.1 — real Keplerian ephemeris

state.windows is a regenerable cache; migrateEphemerisWindows() clears it on pre-v57 load so launch windows regenerate from real Earth→target phase geometry (with eccentricity-driven quality) instead of the old fixed-cadence + random-quality synthesis. committedWindow (a concrete absDay + quality the player already picked) is preserved as-is. No new persisted fields; purely a cache invalidation + physics swap, so no balance migration beyond the (intended) shift in window dates/qualities on next regeneration.

## v56 — #89 slice 1 — tracking-station network backend

state.trackingStations (built station ids, TRACKING_STATIONS in data.js). Purely additive: reads through trackingStationCount()/trackingUpkeep(), both `||[]`-guarded. The gate itself (missionTechMet) is inert — TRACKING_NETWORK_LIVE=false until slice 2 ships a build UI — so this version bump changes NOTHING about what any existing save can fly; it only adds a (currently unreachable) empty array. No migrate function needed.

## v55 — #14 — pinned research goal

state.researchGoal (a RESEARCH id or null, settable on locked nodes too — it's a highlight/tracking pin, not a purchase). Purely additive: read only through researchGoalProgress()/techHighlightSet(), both of which treat undefined exactly like null (no highlight, no band). No migrate function needed — pre-v55 saves simply load with no goal pinned.

## v54 — E3.5 — derived state.build part graph (additive;

state.stages remains source of truth, graph regenerated on load, safe to drop) cruise. New optional `cargo` field on any mission/contractOffer object (uncrewed payload mass carried through every leg of a `.profile` mission — read only by lvPayload()'s profile branch and simulateMission()'s stackMass(), both via `m.cargo||0`; a mission with no cargo field behaves exactly as before). No new top-level state — Moon deliveries resolve synchronously (days:8, same turn) exactly like Slice 1's LEO deliveries; Mars deliveries (days:210) ride the EXISTING state.activeFlights deferred-flight mechanism unchanged (a normal ctx-bearing record, not a new record shape) — so a mid-cruise Mars delivery save round-trips through the same rehydrateFlights() path any other deferred mission already uses. No explicit migrate function needed. Purely additive, no balance impact on existing saves or any mission that doesn't set m.cargo.

## v50 — #73 Slice 1 — module delivery is a real launch (LEO only)

state.mdSeq (module-delivery id counter, lazily defaulted via `(state.mdSeq||0)+1`, mirrors state.procSeq's pattern) + two new optional fields on state.contractOffers[] items: deliverModule ({facId,modId}) and moduleCost (the base price, locked in at generation so a later balance change can't retroactively over/undercharge an in-flight delivery). Both fields are read only through m.deliverModule truthy checks in finalizeLaunch's success branch and pendingModuleDelivery()'s .find() — old offers (which never have deliverModule) just read as "not a module delivery," exactly the lazy-default convention every other proc-offer field already uses. No explicit migrate function needed. Purely additive, no balance impact on existing saves or existing (repeat-of-type) module purchases.

## v49 — E1.1 slice A — reactive rival race

state.poachHeat (months remaining in a post-fatal-loss window; set by triggerHearing's siblings in finalizeLaunch's two crewed-loss branches and by the hearing's "blame" choice, decremented monthly by tickPoachHeat(), multiplies checkPoaching's roll ×POACH_HEAT_MULT while >0). Per-offer state.contractOffers[].rivalBid ({rivalId,snatchAbs} or absent) set by tickRivalSnatch() when a surging rival bids on an uncommitted procedural offer — forward-compatible by construction (an existing offer object just gains an optional key; old offers read as unbid, exactly the lazy-default convention every other proc-offer field already uses). No persisted state for the budget-hearing decision itself (_pendingHearing is transient, like _pendingInquiry/_pendingSetback). No explicit migrate function needed: poachHeat reads through `||0` everywhere, rivalBid reads through truthy checks — pre-v49 saves just start cold on both. Purely additive, no balance impact.

## v48 — E1.3 — procedural filler contracts

state.contractOffers ([{id:'pc_N',proc:true,name,reqDv,payload,crew,days,payout,rep,minRep,reqResearch?,blurb,expiresAbs}]) + state.procSeq, generated monthly by tickContractOffers() (era + capability-gated via CONTRACT_ARCHETYPES, data.js) up to CONTRACT_OFFER_CAP concurrent, expiring after CONTRACT_OFFER_LEAD months unless referenced by activeMission/buildQueue/hangar. Resolved via the new missionById(id) (checks MISSIONS then contractOffers) at the handful of call sites that resolve state.activeMission by id; deferred-flight/history/program lookups stay MISSIONS-only by design (procedural archetypes are immediate, non-deferred, and deliberately never write state.completed/firstDates/history — finalizeLaunch's success branch gates the whole firsts/milestone block on `!m.proc`, and sciGain uses the routine-tier rate for proc flights too, so a contract offer pays full money once at a discounted rate and is removed on success — never a repeatable science/firsts farm). No explicit migrate function needed: both fields read only through missionById/tickContractOffers, which fall back to []/0 — pre-v48 saves just start with an empty board. Purely additive, no balance impact on existing saves.

## v47 — E1.4 — memorial wall

state.memorial ([{id,name,when,mission,story}]), appended in loseAssignedCrew at the moment a crewed flight kills its astronaut (name snapshotted, so it survives the id leaving state.staff and any future pool edits), rendered in the Personnel tab when non-empty. Read only through memorialRoll(), which falls back to [] — pre-v47 saves just start with an empty wall. Purely additive, no balance impact.

## v46 — E1.4 — per-astronaut flight log

state.astronautLog ({astronautId:[{when,mission,outcome}]}), appended once per crewed flight resolution in finalizeLaunch, keyed by id so it survives the astronaut leaving state.staff (death/fire/quit). No explicit migrate function needed: read only through astronautFlights(id), which falls back to [] when the field or the id's entry is missing — pre-v46 saves just start every astronaut with an empty log. Purely additive, no balance impact.

## v45 — P11 — one late-game crisis (Kessler debris cascade)

state.crisis ({phase,startAbs,severity,peakSeverity,fundedUntilAbs} or null), state.crisisDone ({outcome:'mitigated'|'endured',peakSeverity,months} or null once resolved — a ONE-TIME arc, not recurring), state.leoFlights (cumulative successful LEO-class flights, the trigger's own counter). Eligible from Commercial era (index 4) + leoFlights≥40; a small monthly chance then starts it. Active: LEO-class missions (isLeoClassMission — no profile, reqDv≥9000) fly at up to −12% reliability, scaling with severity; funding a Debris Remediation Program (cost scales with eraStakesFrac(), like the bailout mechanic) brings severity down, letting it go unfunded lets it rise. Resolves 'mitigated' (severity hits 0, bigger legacyScore bonus) or 'endured' (36 months elapse regardless, smaller bonus) — never a hard lockout, just a rising tax. No explicit migrate function needed: all three fields are read through `||`/falsy guards everywhere (state.crisis falsy on a legacy load = inactive; leoFlights||0 = 0), so behavior is unchanged until a save's own play crosses the era+flight-count threshold.

## v44 — P6 6.1 era-transition interstitial — state.eraSeen (index of the last era acknowledged via the full-screen card) + state.eraStartSnapshot ({flights,playerFirsts,rivalFirsts,money,rep} baseline captured when that era began, diffed for the retrospective)

Both persisted. Trigger is DERIVED (eraIndex(currentEra())>state.eraSeen), gated behind the setback>mishap>inquiry>rival-disaster _pending chain (era is lowest priority; deferred to a later settle-point if any decision is pending, never lost since the condition is stateful). eraSeen advances only on Continue; balance-neutral (pure notification). Lazy migration: pre-v44 saves lack both — migrateEraSeen() backfills eraSeen to the save's CURRENT era index (from its own year, NOT 0, so a late-game load fires ZERO stale interstitials) and seeds eraStartSnapshot from current metrics; newGame seeds eraSeen:0 + a Pioneer baseline.

## v43 — P3 failure investigation loop — state.inquiryCredit ({subsystem,rel,flights} or null): a funded uncrewed-loss inquiry into an ascent/staging subsystem grants a +2% additive-R credit (like familyRelBonus) gated to that subsystem, consumed over 3 flights at launch;

a deep-phase failure grants a flat +10⚛ science instead (no persisted credit). Transient _pendingInquiry (fund/decline modal, precedence setback>mishap>inquiry) is NOT persisted. Lazy migration: pre-v43 saves lack inquiryCredit — loadDefaults() seeds it null on both load paths (undefined is already falsy, so behavior is unchanged either way).

## v42 — P2 slice 2.4 — per-facility auto-resupply toggle (fs.autoResupply boolean;

opt-in per facility). On the monthly tick a facility with the toggle ON auto-fires resupplyFacility() once supply falls to/below AUTO_RESUPPLY_THRESHOLD(6) and canResupply().ok — same cost/gate/lifecycle as a manual order (the resupplyInTransit + money gates prevent double-ordering and unaffordable fires). Pure automation, balance-neutral otherwise; each auto-order logs a 'note' line. Lazy migration: pre-v42 facilities carry no autoResupply — migrateFacilityAutoResupply() defaults it false on load (undefined is already falsy, so behavior is unchanged either way); foundFacility seeds autoResupply:false on fresh bases.

## v41 — P1 persistent in-flight missions — state.activeFlights[] (deferred interplanetary flights carry a resolved-at-launch ctx applied on arrival;

ctx stores famId + crewId, not object refs, so a mid-cruise save round-trips; legacy saves default [] via loadDefaults; rehydrateFlights() re-links ctx.m + restores _flightSeq on load).

## v40 — #19 slice B — career progression (staff.xp accrues monthly ×morale ×dept-training, raising effSkill above hire-day base up to +0.15;

dept.training level bought with capital; legacy staff default xp 0 via staffXp guard, effSkill==base at xp 0 so no balance migration). #19 slice C (succession + workforce planning) adds no persisted state — reconcileDeptLeads mutates existing dept.lead, gaps + the era-scaled unstaffed-department reliability penalty (0 in Pioneer) are derived — so it needs no bump.

## v39 — #19 slice A — organizational departments (state.departments {deptId:{lead,training}};

legacy saves default via loadDefaults/defaultDepartments; membership is derived from hired staff, leads are balance-neutral when unset);

## v38 — #6 research partnerships — bench-tested / flight-proven components (state.engineStockTested + state.partStockTested, the bench-tested subset of each yard;

legacy saves default {}); a fitted bench-tested component adds +1.5% reliability (cap +6%, benchRelBonus), built at +60% cost / +50% time;

## v36 — #7 sub-assemblies slice 2 — structures & habitats yard (state.partStock {"kind:sub":count}, e.g

"tank:steel"/"hab:closed"; legacy saves default {}); same cost-neutral cadence pattern as the Engine Yard;

## v35 — #7 sub-assemblies — Engine Yard (state.engineStock {engId:count};

legacy saves default {});

## v34 — Time Granularity slice 4b — launch windows day-scheduled (window/committedWindow .abs moved from absMonth to absDay;

migrateWindowsToDays ×30 on pre-v34 load + clears the regenerable windows cache);

## v33 — Time Granularity slice 1 — day-iterating advance() funnel (state.day 0..29 + absDay();

legacy saves default day:0 via load defaults; whole-month advances stay bit-identical so no balance migration needed);

## v32 — CE4(c) era-scaled failure stakes + bailout retune (state.loanInterest — permanent bridge-loan debt service;

legacy saves default to 0 via load defaults + loanInterest() guard);

## v31 — CE4(b) standing resupply obligations (per-facility supply/starvedMonths;

legacy facilities default to fully provisioned via facilitySupply());

## v30 — CE3(c) lunar architecture fork (state.lunarArch, null=uncommitted;

luna_landing reqResearch moved to per-arch gates);

## v29 — CE3(a) company doctrine (state.doctrine, null=undeclared/neutral);

## v28 — CE2(c) juggernaut capstone (state.standingProd/juggernautReached);

## v27 — CE2(b) launch cadence (state.padMonthAbs/padMonthUsed) — load defaults seed all of these;

## v26 — CE1 rival agents (state.rivalState), seedRivalState migrates old rivalFired
