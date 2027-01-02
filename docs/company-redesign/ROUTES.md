# Current routes and where they go

**OV-C2.1 · December 21, 2026.** Every way into the game's screens before the shared shell is built, and the department each one moves to in [design §4](README.md#4-headquarters-and-navigation). Work from this list in OV-C2.2 to OV-C2.6. Remove an old route only when its row's new home works.

[`tests/test-route-inventory.js`](../../tests/test-route-inventory.js) reads the source and fails if a scene, Cape building, dialog, pop-out, rail section, bench tab or shortcut is missing here. When you add or retire a route, update its row.

## Departments at a glance

| Department | Comes from |
|---|---|
| Headquarters | Command Center, Cape, Up Next, Needs you, advisor, checklist, urgent notices |
| Engineering | Design Bench, investigations, engine tests, saved designs, families |
| Production | Production half of the Infrastructure dialog, build queue, hangar, materials |
| Operations | Go/no-go, launch and flight playback, missions in flight, flight teams, docking |
| Commercial | Contracts drill, passive income, mandates, special contracts |
| Research | R&D scene, divisions, partnerships |
| Personnel | Personnel dialog, astronaut roster |
| Finance | Finances dialog, public support, financing and reorganization |
| Infrastructure | Outposts scenes, facility half of the Infrastructure dialog, depot market, tracking stations |
| Solar System | Solar System scene and its pop-outs |
| Company History | Chronicle, Wire, annals, memorial wall, programs, ambition |
| Menu (not a department) | Settings, saves, shortcuts, help |

Rivals and Doctrine have no department in the design. They live here: Rivals under Commercial, because the choice is which work to race for, and Doctrine under Headquarters, because it is a company-wide priority.

## Scenes

| Id | Today | Key | Hidden in Basic until | New home |
|---|---|---|---|---|
| `command` | Command Center | 1 | — | Headquarters |
| `bench` | Design Bench | 2 | — | Engineering. Launch and test choices hand off to Operations |
| `rnd` | R&D | 3 | — | Research |
| `map` | No page since OV-W11b: it opens the world map over the page that is there | — | first deep-space or tracking need | Solar System |
| `station` | Outposts, orbital board | 5 | Crewed Orbit or an Earth-orbit facility | Infrastructure |
| `base` | Outposts, surface board (shares the Outposts button) | — | Lunar Landing, Mars Orbit or a surface facility | Infrastructure |
| `commercial` | New in OV-C2.3: open jobs, then every contract and passive income | 2 | — | Commercial |
| `production` | New in OV-C2.3: orders, finished rockets, factory, materials | 4 | first order or flight | Production |
| `operations` | New in OV-C2.3: go/no-go per finished rocket, flights under way, launch calls, fleet | 5 | first order or flight | Operations |
| `finance` | New in OV-C2.6: cash, promises, monthly lines with links to their source, transactions, public support | 6 | — | Finance |
| `personnel` | New in OV-C2.6: the job waiting on people, departments, hiring, roster | 8 | first hire, staffing gap or crewed job | Personnel |
| `sites` | New in OV-C2.6: supply warnings, every site, founding, propellant market. The boards open from here | 9 | as `station` or `base` | Infrastructure |
| `history` | New in OV-C2.6: the record, memorial, Wire, retirement; Programs and ambition on a second tab | — | first flight | Company History |
| `rivals` | New in OV-C3.4: races for a first, rival forecasts, dossiers, counter-offers | — | — | Commercial |
| `doctrine` | New in OV-C3.4: company doctrine and what each does to the job in hand | — | — | Headquarters |
| `fleet` | New in OV-C4.1: products with their revisions, rockets, flights and earnings; drawings; retired types. Also opened from Operations, the bench and payments in Finance | — | — | Engineering |
| `testing` | New in OV-C4.3: engine stand, tests before launch, investigations and research for one flight, with rehearsal apart; what is proven | — | — | Engineering |
| `craft` | New in OV-W1: the second tab of Engineering. Every satellite job and probe, what each asks for, your design for it, and the research still to come | — | — | Engineering |
| `modules` | New in OV-W1: the third tab of Engineering. Outposts, your own modules, ready-made modules, and the research still to come | — | — | Engineering |

The keys above are from before OV-C2.2; the sidebar's keys are in `src/departments.js`.

Older saves may name `planner`, `missions`, `programs`, `rivals`, `personnel`, `infra` or `settings`. `personnel` and `rivals` are screens again. `RETIRED_TABS` sends `missions` to Commercial, `programs` to Company History, `infra` to the Infrastructure page and the rest to Command Center. All seven still resolve.

## Cape buildings

| Key | Label | Opens today | New home |
|---|---|---|---|
| `pad` | Launch Pad | Operations *(moved in OV-C2.3)* | Operations |
| `mission` | Mission Control | Commercial *(moved in OV-C2.3)* | Commercial |
| `mfg` | Manufacturing | Production *(moved in OV-C2.3)* | Production |
| `prod` | Production | Production *(moved in OV-C2.3)* | Production |
| `rnd` | R&D Lab | R&D | Research |
| `personnel` | Personnel | Personnel *(moved in OV-C2.6)* | Personnel |
| `track` | Tracking *(new in OV-W2)* | The world map | Headquarters |
| `infra` | Orbital Ops | Infrastructure *(moved in OV-C2.6)* | Infrastructure |
| `map` | Trip Planning *(was Solar System until OV-W11b)* | The trip planner on the world map | Solar System |
| `rivals` | Rivals | Rivals page | Commercial |
| `doctrine` | Doctrine | Doctrine page | Headquarters |

Before OV-C2.3, three buildings opened the same dialog. Manufacturing and Production now open the Production page. Orbital Ops opens the Infrastructure page since OV-C2.6.

## Working views

These are places to work, not interruptions. In the new shell they become department pages that Back can return to.

| Route | Shows | New home |
|---|---|---|
| `openContractsPopout` | Contracts in a large overlay | Commercial |
| `showTeamPicker` | Flight director and console seats for one mission | Operations, linked from Personnel |
| `showFleetRegistry` | What is active now: flights, hulls, facilities, crew, satellites | Also on the Operations page since OV-C2.3. Records are on the Fleet page |
| `openFleet` | One product, rocket or the whole Fleet page | Engineering |
| `openDrawing` | A saved design, on the bench | Engineering |
| `openRevisionCompare` | One product's page, at its design comparison | Engineering |
| `showOrbitAssetOperations` | Orders for a craft in orbit | Operations |
| `showGo` | Opens the trip planner on the world map with that craft | Operations |
| `showOwnPlan` | Another plan for a craft on a trip of its own | Operations |
| `showGround` | Where its lander can come down, what each place costs, and letting it go (OV-X7a) | Operations, on the world map |
| `showRise` | When a lander can lift off again, and what it costs to meet its ship (OV-X7b) | Operations, on the world map |
| `showJobPlan` | Another plan for a mission on its way: call it back | Operations |
| `openWorld` | The world map (OV-W2): everything the company has, where it really is, from the Cape to the planets, on one clock. A craft is flown from it, and closing that comes back to it | Headquarters: the Tracking building, the World map button; Solar System |
| `openPlan` | The world map at its trip planner (OV-W11) | Map, Up Next, the research page |
| `openOrbit` | Flies or watches one craft in orbit round the Earth, from its own orders page or the registry (OV-P4d) | Operations |
| `openFell` | Watches a piece that the last rocket dropped, from the last-flight card (OV-E7a). Changes nothing | Engineering, Headquarters |
| `openStar` | Shows the night sky of the town over which a last stage burned, from the last-flight card (The Slow Star). Changes nothing | Engineering, Headquarters |
| `openHome` | The way home of a mission, flown by hand before it is settled (OV-E4). Opened by the flight itself | Operations |
| `showStationVisitorOperations` | Orders for a craft docked at a station | Operations |
| `showQuietAsk` | An engineer's one question about a small probe (OV-C6.5) | Headquarters, from Needs you |
| `showQuietPlate` | The line for the probe's plate | Opened by `showQuietAsk` |
| `showKnock` | An engineer asks the player not to fly (OV-C6.7) | Any Fly button, before a launch from the hangar |
| `showLanderShop` | The lander workshop: build the Moon lander part by part (OV-B1) | Engineering, on the Lunar Lander card |
| `showCraftShop` | The satellite workshop: build the satellite or probe for this job (OV-B3) | Engineering, on the satellite card; the hangar's Satellite button |
| `showModShop` | The module workshop: design a module for a station or a base (OV-B5) | A station's or base's page, "Design a module"; on a design's card, "Change it" |
| `showFlightsModal` | Missions in flight, recall | Operations |
| `showChronicle` | The 1990, 2060 and 2100 ceremonies, and retirement. The everyday record is the Company History page | Company History |
| `showFailure`, `showFailureModal` | A failure beside the attempt after it: the part, what is known and what changed. From the last flight and from a finished rocket | Operations |
| `openRecordOf` | The company record for one rocket, person or customer | Company History |
| `openRecordYear` | Company History, searched for one year | Company History |
| `openHistoryRecord` | Company History on its record tab | Company History |
| `openPrograms` | Company History on its Programs and ambition tab | Company History |
| `openLook` | Company History on its Looking back tab: today, or one that was kept | Company History |
| `openPublicSupport` | Finance, at the public support card | Finance |
| `openLedgerRef` | From a payment on Finance to its rocket, site, order or department | Finance |
| `openRoutePlan` | The bench on its Mission tab, from the trip planner on the world map | Engineering |
| `showFrontPage` | One newspaper front page | Company History |
| `openOutposts` | Last used outpost board, from the Infrastructure page | Infrastructure |

OV-C2.6 replaced five dialogs with pages: Infrastructure, Personnel, Finances, Public support and Programs. The Chronicle's everyday view became a page too. OV-C3.4 did the same for Rivals and Doctrine, listed under Commercial and Headquarters.

## Decisions and notices

These interrupt. OV-C2.4 decides which still stop the clock and which become inbox items. A launch decision is tied to its flight and must stay resumable after a reload.

| Route | Asks or tells | New home |
|---|---|---|
| `showWeatherModal` | Hold or fly | Operations |
| `showLiveCallModal` | Continue or abort during ascent | Operations |
| `showReserveModal` | Spend propellant reserve | Operations |
| `showOrbitalManeuverDecision` | Change orbit | Operations |
| `showAnomalyModal` | In-flight anomaly | Operations |
| `showRescueModal` | Rescue a stranded crew | Operations |
| `openLanding` | Picks up a Moon landing, new or half flown | Operations |
| `showLanding` | Choose who flies the Moon landing, and fly it | Operations |
| `openLandView` | Builds the cockpit and the 3D Moon behind it | Operations |
| `showLandingDeep` | The same landing from the pilot's seat, when 3D is available | Operations |
| `openPad` | The launch waits on the pad: who flies, then Launch. Also picks up a flight by hand after a reload | Operations |
| `openFlightForDecision` | Opens playback at one of the calls above | Operations |
| `showInstantCall` | The same calls with instant playback | Operations |
| `showFlight3DDecision` | The same calls over the 3D view | Operations |
| `showSampleDecisionModal` | Bank or sell a returned sample | Research |
| `showDiscoveryModal` | Observatory discovery or fault | Research |
| `showSetbackModal` | Research setback | Research |
| `showResearchNoticeModal` | Research finished | Research, routine notice |
| `showStaticFireModal` | Engine test result | Engineering |
| `openInvestigation` | Records a failure investigation, no dialog of its own | Engineering |
| `showMishapModal` | Resupply route interruption | Infrastructure |
| `showMandateModal` | Government mandate offer | Commercial |
| `showHearingModal` | Budget hearing after a loss | Finance |
| `showCrisisModal` | Global crisis | Headquarters |
| `showRivalDisasterModal` | Rival accident, offer help | Commercial |
| `showAnnualReview` | Pick next year's objectives | Headquarters |
| `showEraInterstitial` | New era begins | Headquarters, routine notice |
| `showMilestoneModal` | A first | Company History, routine notice |
| `showVictory` | A landmark first | Company History, routine notice |
| `showYear`, `showYearModal` | One past year: what happened, what was promised, who mattered | Company History |
| `showLookDue` | An ambition met, or a company that stands on its own: the way in to its look back | Company History |
| `showInsolvencyContinuityModal` | Out of cash: financing or reorganization | Finance |
| `showReorganizationSuccessModal` | Recovery flight succeeded | Finance |

## Pop-outs

Large overlays. Tab and 1–5 hop between them, Esc or Enter closes. The number order is bench, station, base, map, command, which differs from the scene keys above.

| Route | Shows | New home |
|---|---|---|
| `openVehPopout` | Vehicle editor | Engineering |
| `openHangar` | The hangar (the bench) filling the screen | Engineering |
| `openStationPopout` | Station board | Infrastructure |
| `openBasePopout` | Base board | Infrastructure |
| `openAssemblyPopout` | Shared code behind those two | Infrastructure |
| `openEarthPopout` | Earth and launch sites | Solar System |
| `openCCPopout` | Cape | Headquarters |

## Always on screen

| Element | Id | New home |
|---|---|---|
| Date, capital, reputation and the other counters | `topbar` | Top bar. Expert counters stay behind density |
| Day, week and month controls | `tArrowDay`, `tArrowWeek`, `tArrowMonth` | Top bar |
| Operations log | `opsTimeline` | Headquarters, with full history in Company History |
| Up Next and Needs you | `outlinerCard` | Headquarters timeline and inbox *(done in OV-C2.4, `src/attention.js`)* |
| Advisor, objectives, overview | `ccLeft` | Headquarters. Its recommendation moved to the Next step card in OV-C2.4 |
| Checklist and Next step card | `coachPanel` | Headquarters, same recommended action |
| Rail section: Mission | `raccMission` | Commercial and Operations, by context |
| Rail section: Plan | `raccFlight` | Engineering and Operations |
| Rail section: Goals | `raccObj` | Headquarters |
| Rail section: Contracts | `raccContracts` | Commercial |

Until OV-C2.4 the checklist, advisor, Last Flight card, Needs you and rail sections each suggested a next action. Now `nextAction()` supplies one. The checklist or Next step card shows it, and the Mission section and recap repeat it. The Last Flight card shows its own only when that card is hidden.

## Bench tabs

| Key | New home |
|---|---|
| `vehicle` | Engineering |
| `modules` | Engineering |
| `customize` | Engineering |
| `designs` | Engineering |
| `families` | Engineering |
| `mission` | Engineering for architecture. Solar System shows the same launch windows and the active route since OV-C2.6 |

Since OV-C2.5 the bench opens with the brief (`benchBriefHTML` in `src/bench.js`): the job, its limiting requirement, the resize preview and the lesson, with the guide as one row above it (`benchGuideHTML`). Locked parts sit behind **Show the full catalog** (`toggleBenchCatalog`). The flight ledger, breakdowns and notes sit behind **Full analysis**, which starts open in Expert.

The bench also holds the Last Flight card (`lastFlightCardHTML`), open investigations (`investigationHTML`) and the go/no-go block (`goNoGo`). The first belongs to Headquarters, the second to Engineering and the third to Operations. Since OV-C2.3 the result leads at Headquarters and each finished rocket has its go/no-go in Operations. The bench keeps both until OV-C2.5.

## Menu, saves and help

| Route | New home |
|---|---|
| `showSettingsMenu` | Menu: playback, sound, wide, full screen, launch policy, theme, difficulty, density |
| `showStartup` | Start screen |
| `showRecap` | Start screen, returning player |
| `showManageSaves` | Menu: slots, export, import |
| `showPastCompanies`, `showPastLook` | Start screen and Looking back: companies you left, each to read or take up again |
| `showRestoreRing` | Menu: automatic backups |
| `showHotkeyHelp` | Menu |
| `openDepartment` | OV-C2.2 sidebar: opens a department by name |
| `showAllDepartments` | OV-C2.2 sidebar: every department with links to what is inside. The text alternative to the Cape |
| `openNextEvent` | OV-C2.2 top bar: opens the soonest dated item in Up Next |
| `openDevPanel` | Unchanged, Ctrl+Shift+D |
| `showModal` | Shared dialog frame, not a route |
| `showOlderLog` | More log entries, stays with the log |
| `showOlderFrontPages` | More front pages, stays with Company History |
| `showTechTip` | Tech tree tooltip, stays with Research |

Launch policy is a standing order as well as a setting. It belongs in Operations with a link from the menu.

## Shortcuts to keep

| Key | Does today | In the new shell |
|---|---|---|
| `p` | Nothing before OV-X7e | **New.** On the world map, with a lander on its way down: click on the ground to choose where it stands |
| `g` | Nothing before OV-X7e | **New.** On the world map, with a lander: paints the ground by how steep it is |
| `Control` | Nothing before OV-X7a | **New.** Less throttle while a lander is flown by hand on the world map; Shift gives more |
| `1`–`9`, `m` | Jump to a scene (1–6 before OV-C2.2) | **Changed.** Opens a department; the number is fixed, pinned or not |
| `b` | Nothing before OV-C2.2 | **New.** Back |
| `Tab` | Next scene before OV-C2.2 | **Changed.** Moves keyboard focus, as on any page |
| `Escape` | Close dialog, leave a drill, then go to Command Center | **Changed.** Close, then Back |
| `Space` | Fly the ready mission, or pause the clock | Keep |
| `Enter` | Change playback speed. Closing the Infrastructure dialog went with the dialog in OV-C2.6 | Keep in playback |
| `ArrowLeft` `ArrowRight` | Playback speed during a flight: slower, faster | **New** (2026-12-26). Every launch starts in real time |
| `F1` `F2` `F3` | Day, week, month | Keep |
| `p` | Pause or resume | Keep |
| `+` `-` | Clock speed, or tech tree zoom | Keep |
| `0` and arrows | Tech tree zoom and pan | Keep |
| `[` `]` | Collapse side rails, or rotate a selected module | Keep |
| `r` | Rotate a selected module | Keep |
| `h` | Hide the top bar | Keep |
| `c` | Flight camera | Keep |
| `?` | Shortcut help | Keep |
| `D` | Developer panel, with Ctrl+Shift | Keep |

## Preferences outside the save

`ov_wide`, `ov_theme`, `ov_uiscale`, `ov_fs_optout`, `ov_sound`, `ov_anim_speed`, `ov_speed_unit`, `ov_pilot`, `ov_raw`, `ov_staging`, `ov_flight_info`, `ov_rail_l`, `ov_rail_r`, `ov_tlFilter`, `ov_tlCollapsed`, `ov_flight_cam`, `ov_gfx_quality`, `ov_map_quality` and `ov_map_mode` live in the browser. View density (Basic, Advanced, Expert) and launch policy live in the save. Keep both arrangements. During a launch the flight view also has a Map button (M), and in orbit a Continue mission button; neither is saved. Left Shift and Left Ctrl move the throttle while an engine burns; that is not saved either. Every launch waits on the pad for Space, which also skips the countdown. Flown by hand: W and S tip the nose down and up, A and D turn it, Q and E roll it, R and F also move the throttle, X stops or lights the engine, T hands over to the autopilot or takes it back, C switches raw control on or off (kept in `ov_raw`), P or Esc pauses. The launch in the save holds the pilot's orders.

## Problems found while mapping

1. **No Back.** A dialog closes to whatever scene is behind it. Bench tab, contract filter and scroll position are not remembered. *Fixed in OV-C2.2.*
2. **Three buildings, one dialog.** Manufacturing, Production and Orbital Ops all open the top of the Infrastructure dialog. *Fixed in OV-C2.3.*
3. **Shortcut help is out of date.** It lists six scenes including Station and Base. There are five, and 6 does nothing. *Fixed in OV-C2.2.*
4. **Pop-out numbers disagree with scene numbers.** 1 is Command Center on the page and the bench in a pop-out. Still true after OV-C2.2.
5. **Tab changes scene** when no control is focused, so a keyboard user cannot start moving through the page. *Fixed in OV-C2.2.*
6. **Five sources of advice** can be visible together. *Fixed in OV-C2.4.*
7. **Next launch button overflows** its card on the Command Center at both sizes when the action has a long name. *Fixed in OV-C2.2.*
8. **Weather text overflows** its box in the 2D flight view at 1366×768.
9. **Side rail covers Cape labels** at 1366×768: R&D Lab and Personnel are partly hidden.

## Baseline captures

[`baseline/`](baseline/) holds the interface before the shell changes, at 1366×768 and 1920×1080: fresh start, blocked bench, ready hull, pending weather decision and a mature company. Recreate them with `node tools/capture-ui-baseline.js <folder>`. The states are built by the script from a fixed seed. The mature company is staged, not played. Flight is drawn with the 2D fallback, so these pictures are for layout and not for 3D graphics.
