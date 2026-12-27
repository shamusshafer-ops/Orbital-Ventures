# Orbital Ventures · Roadmap

**The only work list for this project.** Start at the first unchecked item and work down. Updated December 25, 2026.

[Design document](docs/company-redesign/README.md) (what the game should be) · [Route inventory](docs/company-redesign/ROUTES.md) · [Finished work](ROADMAP-HISTORY.md) · [Retired plans](docs/archive/README.md)

## At a glance

| Order | Phase | Outcome | Left |
|---:|---|---|---|
| — | 1. Foundation and correctness | Trust a quote, an outcome and a recovery path | Built; owner check is OV-R2 |
| — | 2. Interface redesign | Run the opening from Headquarters | Built; owner check is OV-R3 |
| 1 | [Clear the deck](#clear-the-deck) | One codebase, checked by the owner | 2 steps |
| 2 | [Honest flights](#honest-flights) | Every flight number describes the flight that happened, and I can change it | Done |
| — | [3. Company management](#phase-3) | Compare real promises and competing uses of capital | Done |
| — | [4. Engineering and production](#phase-4) | Run repeatable products and delegate routine jobs | Done |
| 3 | [5. Campaign progression](#phase-5) | Meaningful decisions across a roughly twenty-hour career | 1 step |
| 4 | [6. Personality and immersion](#phase-6) | Remember people, rockets, places and consequences | 4 steps |
| 5 | [7. The final frontier](#phase-7) | Make distant operations worthwhile and finish a career | 6 steps |

**In hand: building (OV-B).** The owner asked on 2026-12-25 for much deeper building, tied to research, with real consequences. Their answers: parts go anywhere on a hull, with snapping and symmetry; faults have certain, explained causes and the bench warns first; start with the lander; in the end one builder with an automatic design in place of the sliders.
- [ ] **OV-B1 · The lander workshop.** Built 2026-12-25. The owner tried it ("very well done") and asked for more.
- [ ] **OV-B1b · Life support and robot landers.** Built 2026-12-25; the owner is to try it. The owner also approved correcting the crewed Moon, Mars and Titan landings, where the lander had to push the orbiting transfer stage, with pay cut to match ("a lean towards harder is ok").
- [ ] **OV-B2 · The outside of the rocket.** Built 2026-12-25 in the hangar, under *Outside*; the owner tried it ("well done"). 22 parts, placed anywhere on a stage.
- [ ] **OV-B2b · Research and parts.** Built 2026-12-25; the owner is trying it. Materials get lighter and tougher, electronics smaller and thriftier, prices rise with a new material and fall with better factories. Nine later parts. The Research screen shows what each project opens.
- [ ] **OV-B2c · Main tanks look like what they are made of.** Built 2026-12-25. The bench's own tank choice, now also in the hangar under *Stages*.
- [x] **OV-B3 · Satellites and probes you build.** Built 2026-12-25, tried and approved by the owner. Jobs ask for abilities, not a weight; each delivery can carry the customer's satellite or your own, which lives on and dies of a real cause. Five probes of your own: Moon, Venus, Mars, Jupiter, Saturn.
- [ ] **OV-B4 · One builder.** Built 2026-12-25; the owner is to try it. The hangar has every tool (Stages, Outside, Payload, Look and saved), "Design it for me" draws up a whole rocket for the job, saved designs say whether they do it, and the stage sliders are gone where there is 3D.
- [ ] **OV-B5 · Stations and bases.** Built 2026-12-25; the owner is to try it. Design each module inside and out, fly it up and dock it, in orbit or on the ground. Named parts wear, spares and crew mend them, and bad air sends the crew home if there is a lifeboat.
- [ ] **OV-B6 · Homes in space.** Built 2026-12-25; the owner is to try it. Start an outpost with a first module of your own, change any module that is already there, or take it off. What is inside decides how long a crew can stay, and you set the tour. Nine more parts; broken parts look broken.
- [ ] **OV-B7 · Tenants.** Built 2026-12-25; the owner is to try it. Customers rent laboratory work, buy propellant or stay at a hub, and you set how much on each outpost's page. They are served before you, pay for what they really get, and leave after three bad months.

**Next: one real world.** OV-W4b-1, OV-W4b-2, OV-W5a and OV-W5b are built and wait for the owner to try them. The last part of OV-W5, how the lander comes out, comes next, then OV-W6 and OV-W7, their order not decided, and all of OV-W comes before OV-P4d-3. The owner kept The Quiet One and The Knock (2026-12-27), so OV-C6.6, OV-C6.8 and OV-C7.6 are open to build. OV-C5.1 still needs the owner's play time. OV-R2 and OV-R3 are the owner's and do not hold up building.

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

- [x] **OV-R1 · `main` and the redesign are one codebase** — `a739c68`
- [ ] **OV-R2 · Owner: Phase 1 exit check.** On the shipped HTML, complete a success and recover from a loss. Save and reload at a pending decision. Confirm that animation on or off gives the same result, and that the Standard recovery route works once loans run out.
- [ ] **OV-R3 · Owner: Phase 2 exit check.** At 1366×768 and 1920×1080, play the opening using only visible controls. Check keyboard focus, zoom, contrast, compact and expert views, reduced motion and the view without 3D. Note the minutes taken and the first hesitation.
  - *Also covers:* the part bench playtest, never done (drag and snap, delete, symmetry, undo, blueprint view, per-stage figures); docking and satellite visuals; the four color themes.
  - *Then decide:* does the slider bench stay beside the part bench? (from OV-C4.2)
- [x] **OV-R4 · The Blender bench parts are kept.** Merged 2026-12-25 at the owner's request, shown in the hangar's part list and on the flat bench. Its two fixes came with it.
- [x] **OV-R5 · Tools repaired, dead code removed** — `6946e10`

<a id="honest-flights"></a>
## Honest flights

**Player outcome.** What I read during and after a flight is what that rocket did, so I can use it to improve the next one.

- [x] **OV-F1 · Honest flights** — `35aa0ec`
- [x] **OV-F2 · Engine cutoff and the cause of a failure** — `578d530`. Kept 2026-12-25: Claude measured it at the owner's request (history).
- [x] **OV-F3 · Fly the landing** — `e4f5308`, `575e716`. Owner's verdict 2026-12-25, after flying the cockpit version: keep it.
  - Extended 2026-12-25 at the owner's request: four landing places in turn, sharper ground at touchdown, an Apollo-style window and a view from outside. Owner's verdict open.
  - *Done when:* pilot and autopilot share one flight model, a reload cannot replay a bad landing, and payment happens once. *Drop if:* the owner always chooses the autopilot.

<a id="phase-3"></a>
## True flight

**Player outcome.** Whether my rocket reaches orbit is decided by flying it, with real gravity, air and speed, not by a sum beside the flight.

- [x] **OV-P1 · The new flight model, beside the old one.** *Built 2026-12-26.* `src/flight-model.js`: round turning Earth, 1976 standard air, drag by Mach number, boosters burning beside the core, steering to orbit. Checked against V-2, Saturn V and Falcon 9. Its trial panel is gone: OV-P2 replaced it.
- [ ] **OV-P2 · The new model decides.** *Built 2026-12-26 (`f7f439a`); the owner is trying it.* `src/orbit.js`: every launch bound for orbit is flown, and that flight is the answer on the bench, in the designers, at the go/no-go, on screen and in the debrief. Jobs still say 9,400 m/s; a rocket shows 9,400 plus what it has to spare. Fins, boosters and other outside parts count in its drag. The cover weighs 8% of the cargo (extended: 12% and 0.5 t) and drops away in thin air. 140 m/s stays in reserve. A strong upper stage may stop, coast and light again near the top.
  - *Balance.* Rockets to orbit cost mostly 4 to 8% less than before, and up to a fifth less in the first orbital years. First-time pay for orbit and Moon jobs, and the launch allowance of service contracts, came down by a tenth. Six bot careers each way to 1970 end with $1.74B on average (before: $1.83B); first Moon landing 1955.5 (1956.0), first crewed orbit 1948.6 (1950.6). `tools/orbit-designs.js` prints the designs.
  - *Gentler start (2026-12-26, owner's report).* Rockets leaned 43° within 10 s of liftoff. Now they climb straight up until 60 m/s and 150 m, then lean at a rate set by weight and thrust, held closer to their path the thicker the air. The first satellite rocket leans about 10° at 10 s and 37° at 30 s; a Moon rocket 0° and 11°. The rocket is drawn the way it points. Six bot careers to 1970 now end with $1.43B on average and the first Moon landing at 1956.3; putting the tenth of pay back gave $1.42B, so the cut stays.
  - *Instruments (2026-12-26).* `src/navball.js`: a nav ball, climb rate and heading during the climb, and speed in m/s, km/h or mph (remembered). The ball takes any attitude, ready for player flight.
- [x] **OV-P2d · Flights that come back down, on the same model.** *Built 2026-12-26.* `src/suborbit.js`; the older sum and its 0.2 s step are gone. Each job has a goal the flight must meet, set by the speed it quotes: First Flight 20 km high, Sounding Rocket 80, Reach Space 100, First Astronaut 190, High-Altitude Science 700, Reentry Test 3,300 km away. Contracts follow the same curve, so old ones ask what they did. The flight passes its goal by 6% for engines a little weak. Quoted speeds came down to what the goals take: Sounding Rocket 1,700 m/s, Reach Space 1,900, First Astronaut and tourist flights 2,500. The first rocket now holds 1.4 t, so it still needs a bigger tank for its second job. Recovery ships wait at 60, 100, 200, 600 and 3,700 km, and a landing counts within 5% (was 10%). Six bot careers to 1970: $1.63B on average, first Moon landing 1956.6.
- [x] **OV-P2e · Launch map, and staying with the rocket in orbit.** *Built 2026-12-26.* `src/flight-map.js`. **Map** button (or M) during a launch: the Earth from the side at true scale, the way flown, the way planned, and where the rocket goes if the engine stops now, with its highest point and landing place or its orbit. That line (`flightFreePath`) needs only a place and a speed, so player flight can use it as it is. At engine stop the flight stays with the rocket on the orbit it really reached (`orbitCoastSample`), day and night, for as long as wanted; **Continue mission** goes on to the debrief, the way home, the docking or the Moon. The orbit debrief shows the orbit flown. Smaller nav ball. Fixed: a press on the unit buttons started a camera drag and lost its click; a page refresh behind a flight started away from the Command tab froze the 3D view.
- [x] **OV-P2f · Tanks, Δv and a throttle; a nose that keeps to its path.** *Built 2026-12-26.* `src/throttle.js`. The bottom row of the flight view shows what is left in each stage and the boosters, the speed those tanks could still give in space, and the throttle. **Left Shift** opens it, **Left Ctrl** closes it (or − and +), only while an engine that can be throttled burns, and only as deep as it goes: methane engines to 40%, the J-2 to 80%, the RL10 to 10% once Deep Throttling is known; every other engine runs at full. Each setting is flown again by the flight model, with a new turn when the old one no longer serves. The mission is still settled at liftoff, so a setting that would miss the job is refused. The nose now stays within 12° of the path; only a rocket with far too much thrust may point lower to reach a clean orbit, and an orbit that dips into the air is no orbit. *Next for player flight: settle the mission after the flight, then hand over the steering.*
- [x] **OV-P3a · A rocket that can tip over.** *Built 2026-12-26.* `src/flight-body.js` flies the rocket as a body that turns in pitch, yaw and roll. Weight, balance point and inertia change as the tanks drain. The nose, each step in the hull and each fin feel their own wind. `src/steering.js` turns the bench design into that body. It steers only with what it carries: engines that lean (each has its own angle), exhaust vanes, steering motors, moving fins, gas jets. The autopilot flies it with those and no more. A design that cannot hold its course tips over and breaks up, and the hangar says so first, with a **Make it steerable** button. The quick point model still sizes rockets; the body decides what the finished one does. Hull widths are now the drawn ones, so air drag is several times what it was. The V-2's stock fins are sized to keep it straight with the engine off. The starter carries 2.4 t. *Most engine angles are estimates: only the Agena's and the F-1's were looked up.* Not modelled: bending, sloshing.
- [x] **OV-P3b · Flown by hand.** *Built 2026-12-26.* `src/hand.js`. Every launch waits on the pad and asks who flies; Space launches, Space again skips the countdown. W/S, A/D and Q/E ask for a turn, gentle at first and slower in thick air, and the computer holds the nose when they are let go. A blue mark on the nav ball shows where the autopilot would point. X stops and lights the engine, T hands over to the autopilot and back, P pauses. The rocket is flown live on the body of P3a, so only its own hardware turns it. Nothing is paid or lost until the flight ends, and then what happened counts: breaking up, falling short, a wrong orbit, or the goal. Hidden losses in the climb still come at their second; a guidance fault makes the nose drift, and a pilot can save it. Skip lets the autopilot finish from where the rocket is. Each order is kept with its step, so a reload flies the same flight to the same moment. Flights without the 3D view, and automatic ones, go as before.
- [x] **OV-P3c · Wind, raw control, and parts that come off.** *Built 2026-12-26.* `src/wind.js`: every launch has its own wind, with a jet stream near 11 km, gusts, and on bad days a gale aloft, a shear layer or a storm. The autopilot flies the turn planned for still air and leans into the wind while the air presses hard; the same wind works on a flight by hand, with a pink mark on the nav ball for where the air comes from. The wind settles the launch by physics: a rocket that breaks or misses in it is lost, whatever its luck was. The range now flies the rocket through high winds and shear before it asks, so those two calls have no made-up penalty; lightning, cloud and cold keep theirs. When the usual turn would miss orbit in the day's wind, the autopilot flies another lean, or a climb without the coast: rockets without jets drift through a coast, and a breeze was enough to leave them pointed wrong. It also turns straight into the air before a stage runs dry, since nothing steers in the gap. A tall rocket without fins can still be tipped there by an ordinary breeze: the hangar flies six trial days and says so, *Make it steadier* adds the lightest fins that cure it, the design button does the same, and the range holds the launch on a day that would spoil it. Each part outside carries its own load in `flight-body.js`: a fin bends off at its root or shakes loose, a side tank tears its mount, small things blow away, and the rocket flies on with what is left. The story names the part, or the joint where the hull folded. **C** switches raw control: a key leans on the stick, and nothing stops the turn but the pilot. Rockets steadied by fins can be flown that way; one that wants to swap ends mostly cannot. Flying by hand pays nothing extra, by the owner's choice: a better design and a better flight are the reward. *Also fixed:* the sun's glint on the sea broke into a black grid from high up, and the ground went dark between 50 and 95 km because it hid the globe behind it. *Estimates:* the strength of fins and mounts. *Not modelled:* loads on the way down (P4), a booster torn off by itself.
- [ ] **OV-P4 · Real orbits, reentry and landings through air.** Split into slices, in the order the owner approved (2026-12-26).
- [ ] **OV-P4a · The way home, flown.** *Built 2026-12-26 (`d29246a`); the owner is to try it.* `src/entry.js`. A crew's return from orbit, the Moon or a planet is flown by forces: gravity, drag, a little lift, then parachutes. It starts from the orbit the rocket really reached (a 120 m/s burn at its high point), or at the speed the trip home really gives. The scene, the readings (g load, shield heat, distance to the landing), the sound and the debrief read that one flight; the fixed curves are gone. The capsule is as wide as its weight needs. One seat falls without lift and pulls about 8 g; two or three seats steer with lift and pull about 3; the Moon gives 4 to 5. It plays on the flight's own clock, from ten times real speed, and the arrow keys change that. Checked against the usual figures for Mercury, Gemini, Soyuz and Apollo. *Nothing is won or lost by it yet:* two bot careers to 1950 are identical before and after. *Found:* coming home from Saturn at 15 km/s pulls 12.7 g on the gentlest path there is. *Estimates:* capsule shape, blackout, shield temperature. *Not modelled:* the weight of the braking motor, the glow of the gas (matters above 10 km/s), wind, flights that only go up and come down, which still fall as a rocket.
- [ ] **OV-P4b · The capsule is part of the design.** *Built 2026-12-26 (`d29246a`); the owner is to try it.* `src/capsule.js`. In the hangar's Payload tab a crewed job has a capsule of your own: heat shield, parachutes, braking motor, and whether it steers with lift. Each has real weight, so a lighter capsule gives the rocket more and a heavier one gives the crew more margin. The way home is flown with it. A shield that is too thin burns through, small parachutes hit the water too hard, a capsule that cannot steer crushes a crew back from years away, and a motor that is too weak leaves them in orbit for a rescue. Nothing is left to chance: the card, the odds and the go/no-go name the fault first, and the debrief names the same part. No design is the stock capsule, which weighs what it always did and is fit for every job. Jupiter and beyond come home too fast for a capsule of your own, so the stock one flies.
- [ ] **OV-P4c · Coming home by hand.** Choose the moment to brake, then roll the capsule to hold the g load and reach the ship.
- [ ] **OV-W · One real world.** The owner asked on 2026-12-26 for one world in place of joined scenes: pad to orbit to the Moon and back, with every craft really somewhere in it. In steps, each playable alone. This comes before OV-P4d-3.
  - [ ] **OV-W1 · Engineering tabs.** *Built 2026-12-26 (`f7f439a`); the owner is trying it.* Rockets, Satellites and probes, Stations and bases. What research has not opened yet is shown with what it needs. `src/engineering.js`.
  - [ ] **OV-W2 · The world map.** *Built 2026-12-26 (`f7f439a`); the owner is trying it.* A Tracking building with the big dishes at the Cape opens it, and a World map button on Headquarters. The Earth, Moon and planets where they really were, at true size, with every craft, flight, base and dish; globe or flat map; the wheel goes from a craft's hull to the whole system; a craft is flown from it and closing that comes back. `src/world.js` (where things are, the clock), `src/world-view.js` (the screen).
  - [ ] **OV-W3 · Launch to orbit without a break.** *Built 2026-12-26 (`f7f439a`); the owner is trying it.* A craft that stays in orbit goes up at the moment the company's orbit passes over the pad, so it is really where the climb left it, day or night. While the film coasts, "Fly it from here" goes on in the orbit screen with the same view. `src/launch-orbit.js`. Satellites on the map still have made-up places; they should get the one their launch reached.
  - [ ] **OV-W4 · A real Moon trip and back.** Split in three.
    - [ ] **OV-W4a · The trip itself.** *Built 2026-12-26 (`f7f439a`); the owner is trying it.* Every Moon job flies a real path: parking orbit, burn for the Moon, the far side, the landing on its day, the burn for home, the air of the Earth. It takes its days out there while the company goes on. "Fly it from here" goes from the launch film to the craft on the world map; the game calls on the day of a burn or landing; "Go on to" jumps to just before it. `src/moon-trip.js` (the path), `src/moon-flight.js` (the company). BEHAVIOR CHANGE: a Moon flight no longer holds the calendar, and a flyby comes home up to a day later than its contract's six. Tests: `test-moon-trip.js` (496). Fixed after the owner's first try: Continue in orbit dropped to an old flat card. Added: how long a word takes to get there, and when the Moon cuts the flight off and gives it back.
    - [ ] **OV-W4b · Its burns by hand.** Split in two.
      - [ ] **OV-W4b-1 · The burns.** *Built 2026-12-27; the owner is to try it.* `src/moon-hand.js`. "Fly it yourself" on a Moon flight's panel gives the controls: point it (the next burn, forward, back, up, down, north, south), start and stop the engine, small jets for fine work. The panel says all the time what happens if nothing more is done. After each burn the rest of the trip is worked out again from where the craft really is, with a correction when it is off, and the autopilot can have it back at any moment. Late costs more; a burn let go by gets a new plan. Fuel counts: what the design had to spare and 120 m/s in the small jets. Too little left for the job, and it comes home for part of the pay; too little for the way home, and a crew needs rescue. A fault settled at launch still shows at its own burn. Tests: `test-moon-hand.js` (29), `test-moon-hand-rules.js` (23), `test-moon-replan.js`.
      - [ ] **OV-W4b-2 · The landing in the same world.** *Built 2026-12-27; the owner is to try it.* `src/moon-land.js`. The four landing places are real spots on the Moon, marked on the map, and the way there is aimed so that the orbit passes over the one it will land at. It goes where it is day, at the pole on the side that is lit, and says which place when it leaves. "Follow the lander": it leaves the ship, falls to 15 km, brakes, and the landing screen takes over at 1 km up at the speed the map had. Then it stands there with its shadow, lifts off after the days it was built for, and meets the ship; its lower half stays on the Moon for good. The Moon has its own small craters from close by. The lander is the player's own when one was designed. BEHAVIOR CHANGE: an orbit over the north or the pole does not point home every day, so Descartes takes 10 to 11 days, Hadley 10 to 13 and the pole 10 to 14, where every landing took 10; the return burn stays near 900 m/s. Crew air is counted from the planned days. Tests: `test-moon-land.js` (218). Not yet: the small craters are not the ones on the landing screen, and a long stay in the design is cut short when the way home comes first.
    - [ ] **OV-W4c · The planets.** The same for Mars and beyond.
  - [ ] **OV-W5 · Your own craft, all the way.** Asked for by the owner 2026-12-26, after flying to the Moon. Three parts, order open.
    - [ ] **OV-W5a · What you designed is what you see.** *Built 2026-12-27; the owner is to try it.* `src/ship.js`. On the map, in orbit, at the Moon and coming home a craft is drawn from the order it left with: a capsule for its crew size with your heat shield, parachutes, braking motor and flap, your transfer stage with a tank as large as its propellant needs and an engine of its kind, rooms for long trips, and the company colours. Your lander rides on the nose, is gone while it is down, and its top half comes back. Satellites are your design without the parts that broke, and a station is your own modules as you laid them out. Docking uses the same sizes as the picture. Still stock: satellites from passive contracts, which have no design, craft that left before this version, and the capsule in the launch and re-entry films.
    - [ ] **The lander comes from somewhere.** Now it appears out of thin air. It should ride under the fairing, be seen coming out of it, be the lander the player built, and go down from the craft in orbit. *Owner, 2026-12-27: how it comes out is the player's choice, from the ways space agencies really let go of a payload (springs, small thrusters and the like).*
    - [ ] **OV-W5b · Fairings with a real size.** *Built 2026-12-27; the owner is to try it.* `src/fairing.js`. In the hangar, Outside, Nose: twelve ready sizes from 1.6 to 8.4 m across, or sliders for your own at a higher price, and three noses. One half comes off there so that you see the cargo inside. What does not fit is named with how much too wide or tall it is, and cannot be ordered or flown (owner, 2026-12-27). Left alone, the fairing follows the rocket and costs and weighs what it always did; it grows only when your own satellite, module or robot lander needs it. A bigger one weighs more, costs more, drags more when it is wider than the rocket, and moves the balance; a snug one saves weight. The rocket in the hall, on the pad and in flight has the same shape. The extended fairing is now a reinforced one, since size is chosen apart.
  - [ ] **OV-W6 · Status display and nav ball in space.** Asked for by the owner 2026-12-26. The nav ball from the climb carries on into orbit and to the Moon, beside one display of the craft's state.
  - [ ] **OV-W7 · The face of the Earth, again.** Asked for by the owner 2026-12-26: another pass over the ground, sea and cloud seen from above. The night side is nearly black in orbit and on the map, and darker than in the launch film.
- [ ] **OV-P4d · Real orbits.** The owner asked on 2026-12-26 to fly craft that are in orbit, with docking and space walks to follow, so this comes before OV-P4c.
  - [ ] **OV-P4d-1 · Fly a craft in orbit.** *Built 2026-12-26 (`b5951cc`); the owner is to try it.* `src/orbit-fly.js` (physics and autopilot), `src/orbit-view.js` (screen). Every craft round the Earth has a real orbit; one left there by a launch starts in the orbit the rocket reached. "Fly it" is on the craft's own page. It shows highest and lowest point and when each comes, height, speed, lap, tilt and fuel, over a true-sized Earth and on a map. Set the two points and the autopilot flies there, or point and burn by hand. Choose another craft: it works out a quicker and a cheaper way to meet it, flies it, stops 200 m behind, and Dock joins them. A low point in the air brings the craft down. The company's calendar runs with it. BEHAVIOR CHANGE: moving a craft from the menu now costs what the move really takes (3,870 m/s to geosynchronous, was 150). Tests: `test-orbiter.js` (119).
  - [ ] **OV-P4d-2 · Docking by hand.** *Built 2026-12-26 (`3b9d96e`); the owner is to try it.* `src/orbit-dock.js`. From alongside to contact, seen from the docking port or from outside: small jets in six directions, turning, a gauge that shows where to push, and advice in words. It holds up to 0.35 m/s, 0.25 m off the middle and 5° crooked; otherwise it bounces off and says why. A hit above 1 m/s bends the craft's own port for good, with a warning first. "Dock for me" flies the same approach. Craft can now dock with a station and leave it again with their name and fuel. Tests: `test-orbit-dock.js` (81).
  - [ ] **OV-P4d-3 · Space walks.** A crew member outside on a line or with a jet pack, for repairs (a bent docking port first) and for moving between craft.
  - [ ] **OV-P4d-4 · Low orbits decay.** Thin air slowly pulls a low craft down, so a station needs a push now and then.
- [ ] **OV-P4e · Landings through air.** Boosters flying back, Mars and Titan, on the same model.
- [ ] **OV-P4f · Worlds with almost no gravity.** Asteroids and tiny moons such as Phobos and Deimos, where a lander must hold on or it drifts away again. Asked for by the owner 2026-12-26; its place after OV-P4e is an assumption. Saturn's hard return (12.7 g) is put off for now.

## Phase 3 — Company management

**Player outcome.** A customer is a relationship and a promise competes for resources. Having cash creates choices.

- [x] **OV-C3.1 · Finance** — `43b7961`
- [x] **OV-C3.2 · First persistent customer** — `391ffaa`
- [x] **OV-C3.3 · Commercial comparison** — `2801254`
- [x] **OV-C3.4 · Work or growth, races, Rivals and Doctrine pages** — `5bcb000`
- [x] **OV-C3.5 · Recovery with live obligations** — `9726151`

**Exit check, passed** (`9d660d7`, `tests/test-phase3-exit.js`). From the same constrained save, choose the service job in one run and the development slot in another. Compare delivery timing, renewal, treasury and rival position. Trace every difference to a decision or documented event. Reload before and after settlement to verify a single payment and customer update. Both strategies must have a credible use case.

<a id="phase-4"></a>
## Phase 4 — Engineering and production

**Player outcome.** I can build a launch vehicle into a dependable business, replace it deliberately and trust delegated work.

- [x] **OV-C4.1 · Fleet registry** — `58c15de`
- [x] **OV-C4.2 · Revision comparison** — `7b6228f`
- [x] **OV-C4.3 · Testing and evidence** — `387f184`
- [x] **OV-C4.4 · Production runs** — `124da80`
- [x] **OV-C4.5 · Standing order for a proven service** — `0062f8a`

**Exit check, passed** (`0062f8a`, `tests/test-standing-order.js`). Run three deliveries manually and under a matching standing order using controlled draws. Compare dates, expense, hull histories and payments. Introduce a fault and a schedule conflict. Delegation must stop in time for a decision. Retire the family and confirm old records remain legible.

<a id="phase-5"></a>
## Phase 5 — Campaign progression

**Player outcome.** A full exploration career has roughly twenty hours of changing problems. A specialist can pursue a shorter ambition and keep operating.

- [ ] **OV-C5.1 · Establish checkpoints.** *Recording is built (Company History › Career timeline). Open until the owner has played through the points.* Use the nine bands in design §8. Record owner time at first launch, first satellite, sustained service, crew orbit, lunar landing, scaled operations, sustained Mars work, outer-system activity and retrospective. Preserve starting settings and strategy.
- [x] **OV-C5.2 · The opening and First Satellite, measured** — `c06018f`
- [x] **OV-C5.3 · Economic alternatives, measured and fixed** — `56cddf9`
- [x] **OV-C5.4 · Progression and rival pressure, measured and fixed** — `e10838e`
- [x] **OV-C5.6 · Plan the trip to Mars** — `8e20552`. Choose the launch day, the wait at Mars and the way home on a view of the solar system with the planets where they really were. The chosen trip sets the burns, the days away and the supplies, and is the trip that flies. *Owner's request, 24 December 2026; done before OV-C5.5.*
- [x] **OV-C5.5 · Interruptions and downtime, measured and fixed** — `993977f`

**Exit check.** Complete an owner-timed career or a continuous sequence of its saved sessions. Compare actual active hours with the targets and explain deviations worth keeping. Identify the recurring decision in each band. Demonstrate at least two viable strategies with different costs and advantages. An automated calendar alone cannot close this phase.

<a id="phase-6"></a>
## Phase 6 — Personality and immersion

**Player outcome.** I can explain how this particular company became successful and remember the people and machines involved.

- [x] **OV-C6.1 · One linked, searchable company record** — `9cc8240`
  - *Also covers:* Text search over the company record. The archive exists; only category filters do today.
- [x] **OV-C6.2 · The Cape grows with the company** — `4640afa`
- [x] **OV-C6.3 · A failure and the attempt after it** — `e655ea1`
- [x] **OV-C6.4 · Front pages and the year in review** — `6f9f0ef`
  - *Also covers:* Career records and statistics in the review.
- [x] **OV-C6.5 · The Quiet One, first version.** *Built 2026-12-25. The owner kept it, 2026-12-27.* An engineer asks once, early on, to add a few spare kilograms to a flight already being made: a small probe with no fee and no reputation. Declining is final. If accepted, the player writes one line for its plate, which the game stores and does not mention again. Listening costs a small amount every month, shown in Finance as a single line, *Listening*, that can be cut at any time. It sends one short message a year. Never hint that cutting it is wrong. **Keep-or-drop test:** does the owner hesitate before cutting the line in a bad month? If not, drop the idea and C6.6 and C7.6 with it.
- [ ] **OV-C6.6 · The Quiet One, the long years.** C6.5 was kept, so this is open. Messages grow shorter and rarer over the decades as the signal delay grows. The engineer who asked becomes its keeper, ages, trains a successor and retires. If the player stops paying, nothing dramatic happens. Listening can be paid for again years later and may not be answered; say that the outcome is uncertain, without giving odds. Model the probe and its readable plate in Blender.
- [x] **OV-C6.7 · The Knock, first version.** *Built 2026-12-25. The owner then approved heavier flaws (three times the failures, was 1.6), so the warning has weight. The owner kept it, 2026-12-27.* The night before a launch, the engineer on a console asks you not to fly. Only about a part whose risk the player already accepted, and only a handful of times in a campaign. It draws on the hidden flaw the failure rules already decide, so flight odds do not change. Better engineers are right more often; nobody always is. Say plainly that the displayed odds leave the warning out. Fly, or stand down and inspect at the normal cost in time and money. Decide the knock once and save it, so a reload reveals nothing. **Keep-or-drop test:** does the owner ever fly anyway, and dread the countdown? Use the bot to check that standing down is not always the best move. If either fails, drop the idea and C6.8 with it.
- [ ] **OV-C6.8 · The Knock, the silence.** C6.7 was kept, so this is open. Each engineer remembers being overruled, and how they were treated when they were wrong. Treated badly often enough, they stop knocking, and the game never says so. After a loss, the investigation may record that someone had concerns and did not raise them. A desk drawer keeps every warning given, including the ignored ones. Protégés inherit their mentor's habit of speaking up or staying quiet. The C7.4 retrospective opens the drawer.

**Exit check.** From a mature save, find a retired rocket, its successor, a lost flight, a person who contributed and a change financed by company earnings. Verify the newspaper and annual review against source records. Changing presentation cannot alter the outcome.

<a id="phase-7"></a>
## Phase 7 — The final frontier

**Player outcome.** Orbital infrastructure changes which promises I can keep. A long career has a satisfying conclusion.

- [ ] **OV-C7.1 · Explain a difficult route.** Show outbound and return legs, stack mass, closest shortfall, tracking, crew requirements and dates. Preview how a downstream fix changes earlier stages. Replan a missed window with the actual hull.
  - *Also covers:* Clickable breadcrumbs on the Solar System map, and a small locator if deep zoom still disorients. Set real coast times (`coastDays`) on one lunar and one Mars mission; no mission uses them yet.
- [ ] **OV-C7.2 · Demonstrate infrastructure value.** Compare a direct plan with a depot or assembly plan for the same job. Include tanker deliveries, docking, supplies, losses, operating expense and failed rendezvous. Identify what became possible or cheaper.
  - *Also covers:* Measure the Depot and Shipyard station tiers, which no bot run has reached.
- [ ] **OV-C7.3 · Close the operating cycle.** *Built 2026-12-25; the owner is to try it.* Far bases are supplied by several ships at once, a shortage can be bridged, return fuel comes from a base's own tank, one base can feed another, and closing or opening an outpost has real consequences. Run a station service, lunar delivery, Mars crew or cargo exchange and an outer-system supply case. Include shortage, local production where available, customer settlement, mothballing and restart.
  - *Also covers:* Make local propellant depend on plant output, power and stored fuel instead of research alone. Supply routes between sites belong here.
- [ ] **OV-C7.4 · Complete the career.** Retain existing ambitions. Offer a retrospective for a sustained commercial company as well as an exploration achievement. Show fleet economics, people, failures, firsts and remaining possibilities. Support archive, reload and continued play.
  - *Also covers:* The ambition-fulfilled screen never opens because the mission's own milestone screen replaces it. Export the career record as a shareable page.
  - *Built 2026-12-25; the owner is to try it.* `src/look-back.js`. The probe's last line is left for OV-C7.6.
- [ ] **OV-C7.5 · Review expansion proposals.** Revisit deferred content only where a demonstrated strategic choice remains missing. Repeat the owner timing and economy check after changing the late game.
- [ ] **OV-C7.6 · The Quiet One, the ending.** C6.5 was kept, so this is open. Late ships can catch the probe: bring it home to a museum, repair it, or fly alongside and leave it be. No choice scores higher. The C7.4 retrospective ends on how far it got, whether anyone is still listening and the line on its plate.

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
| 2026-12-24 | Owner asked to see the bench from farther back, in a hangar that grows with the decades | OV-H1, the hall, and OV-H2, building inside it, are built. OV-H3 put it in the bench's place on the Engineering screen, always in the current year's hall |
| 2026-12-25 | Owner approved Honest flights ahead of OV-C6.5, after a design and engineering review | OV-F1 is next. Owner then approved programmable engine cutoff (OV-F2) and a piloted landing (OV-F3) to follow it |
| 2026-12-22 | Owner added The Knock, an idea proposed by Claude: an engineer who may know something the odds do not | C6.7 and C6.8, beside The Quiet One. The real mechanic is trust: a company can teach its people to stay quiet. Build C6.7 small and judge it before the rest. |
| 2026-12-25 | Owner asked for every branch to be brought into `main` as one version. It is for personal use, so file size and local storage do not matter for now; they will optimize later | `ov-b5-stations`, `blender-rocket-parts`, `outposts-assembly`, the July bench pass and the solar map notes are merged. Do not hold back art or features to save space |
| 2026-12-26 | Owner asked for correct physics and approved a new flight model on its own branch, in JavaScript, beside the current one | OV-P1 is built on `ov-p1-flight-model`. The model reads nothing from the game, so it could move to another engine later |
| 2026-12-26 | Owner: the new model decides what reaches orbit, after outside parts and fairings, then a rebalance. Launches start at ¼× and the left and right arrows change the speed | OV-P2 is built on the same branch. Every launch starts at ¼×; a change during a launch lasts for that launch |
| 2026-12-26 | Owner: play launches at real speed instead, and speed them up as needed with the same keys | Replaces the ¼× start. 1× is one second of flight per second, up to 100×; the readout shows the flight time and counts down to a relight. After the climb (or splashdown) the scenes play at their own speed |
| 2026-12-26 | Owner: rockets turn too hard at liftoff; add a nav ball and a choice of m/s, mph or km/h. The aim is player flight | The lean after liftoff is gentler and the balance was measured again. Nav ball and speed units are built. OV-P3 is the groundwork for steering by hand |
| 2026-12-26 | Owner: move the suborbital flights onto the new model | One model flies everything from the pad. Jobs that come back down are won by height or distance, not by a speed figure |
| 2026-12-26 | Owner: full rotation from the start; keys ask for a turn, raw control later; choose who flies on the pad, Space to launch and again to skip the countdown; results count, good or bad; the autopilot flies with whatever stability the design has | OV-P3 is split in three: the body (P3a, built), flying by hand (P3b), wind and raw control (P3c) |
| 2026-12-26 | Owner: fly by hand whenever the craft can, for no extra money; the reward is a cheaper or better craft, and the fun. Parts carry real stress and can fail. |
| 2026-12-26 | Owner: a badly designed capsule may kill a crew, as long as the hangar warns first and the failure has a named cause. The order P4b, P4c, P4d, P4e is approved. Saturn waits; add asteroids and moons with almost no gravity | OV-P4b is built. OV-P4f is added for the low-gravity worlds |
| 2026-12-26 | Owner: wants pad, orbit, Moon and back as one world; tabs for rockets, satellites and stations; a world map from Headquarters. Chose: one real world in steps; long flights can be left and rejoined and the game calls; a new Tracking building | OV-W1 to OV-W4, before OV-P4d-3. OV-W1 to OV-W3 are built (`0c88e0e`), and OV-W4a |
| 2026-12-26 | Owner: wants to jump to a craft in orbit and fly it, see its highest and lowest points and change them, and have docking and space walks prepared | OV-P4d is split in four and moved ahead of OV-P4c. OV-P4d-1 is built |
| 2026-12-26 | Owner, after flying the Moon trip: later, another pass over the Earth's surface; the craft on screen should be the one designed throughout; a status display and the nav ball in space; the lander should be seen coming out of the fairing; fairings that what is built must fit in | Noted as OV-W5 to OV-W7. Their order against OV-W4b is not decided |
| 2026-12-27 | Owner keeps The Quiet One and The Knock, and wants OV-W4b next | OV-C6.5 and OV-C6.7 are ticked; OV-C6.6, OV-C6.8 and OV-C7.6 are open. OV-W4b-1 is built |
