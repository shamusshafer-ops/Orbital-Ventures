# Retired plans

These files are kept for their detail and evidence. **None of them is a work list any more.** Open work lives only in [ROADMAP.md](../../ROADMAP.md). Their checkboxes and "not started" labels are not reliable.

Source comments that say "see ROADMAP.md" and predate December 22, 2026 mean `ROADMAP-through-2026-12.md` or `ROADMAP-HISTORY.md`.

| File | What it was |
|---|---|
| [ROADMAP-through-2026-12.md](ROADMAP-through-2026-12.md) | The main roadmap: milestones, gates, tiers, decision loop and evaluation follow-ups |
| [COMPANY-REDESIGN-ROADMAP-through-C3.2.md](COMPANY-REDESIGN-ROADMAP-through-C3.2.md) | The redesign roadmap, with full evidence for OV-C1.1 to OV-C3.2 |
| [BACKLOG.md](BACKLOG.md) | 119 numbered feature ideas from July 2026 |
| [THE-LIST-TO-DO.md](THE-LIST-TO-DO.md) | A shorter copy of the same open work |
| [MIGRATION.md](MIGRATION.md) | Plan for the 3D view and orbital mechanics |
| `HANDOFF-*.md` | Four session handoffs, August to September 2026 |

## Where open items went, December 22, 2026

Items were checked against the code on `feat/company-redesign` (`5d58319`) and `main` (`37b00b6`) by source search and existing records. Nothing was played in a browser.

### Merged into a roadmap step

| Old item | Now in |
|---|---|
| Part bench playtest (Tier 2 A1), docking visuals, theme review | OV-R3 |
| Gate 6 F8, random test failures, browser runner, dead Phaser scenes | OV-R5 |
| Rivals panel (rest of Tier 3.3), Doctrine dialog | OV-C3.4 |
| Gate 3 final re-audit | OV-C3.5 |
| Slider bench or part bench | OV-C4.2 |
| Material and stock micromanagement, manufacturing lines (88) | OV-C4.4 |
| Opening difficulty, First Satellite cost jump | OV-C5.2 |
| Late-game cash | OV-C5.3 |
| Fast history, unmeasured parts, team ceiling | OV-C5.4 |
| Log text search (Tier 3.5, 16) | OV-C6.1 |
| Statistics (104) | OV-C6.4 |
| Solar Map breadcrumbs and locator (SM6.1, SM6.2), coast timing | OV-C7.1 |
| Depot and shipyard tiers unmeasured | OV-C7.2 |
| Interplanetary logistics (part of #21), production-limited local propellant | OV-C7.3 |
| Career export (96) | OV-C7.4 |

### Closed: already built

| Old item | Evidence |
|---|---|
| Seeded random numbers (118) | OV-C1.3, `campaignRandom()` |
| Notification center (15), click-to-jump notices | OV-C2.4 inbox links to the job or hull |
| Guided first launch, progressive command deck (106, 110) | First Flight checklist and OV-C2.3 |
| Header tooltips, desktop layout, font scale (107, 108, 109) | Tiers 0.2 and 0.3, OV-C2.2, UI scale setting |
| Finance and infrastructure panels (most of Tier 3.3) | Pages since OV-C2.6 |
| Solar Map scale note (SM6.3) | "Schematic" note on the map |
| Newspapers (97), era summary (60) | `frontPageHTML()`, `showEraInterstitial` |
| Astronaut training (62) | Trained astronauts, spine step 8 |
| Surface base tiers (80) | November 2026 evaluation |
| Failure learning, logistics manifest, flight teams (Codex handoff) | Decision-loop Phases 2, 4b and 5 |
| 3D view and orbital mechanics (E4) | Shipped in slices; see `ROADMAP-HISTORY.md` |

### Closed: no longer needed

| Old item | Reason |
|---|---|
| Calendar save migration (Stage 4) | Old saves need not keep loading (owner, July 28, 2026) |
| Technology readiness levels | Hardware maturity and qualification do this job |
| Era research limits (92) | Research now costs science |
| Shareholders and stock market | Investor confidence covers the useful part |
| Steam, cloud saves, achievements (98, 99), localization (102), early-access checklist | Personal project, no release planned (owner, December 19, 2026) |
| More dirty-flag rendering (E0.3) | No current slowdown traced to it |
| Old UI baseline captures | Replaced by `docs/company-redesign/baseline/` |
| Outposts selector style, docked checklist position, command center header | Small notes on the layout before the redesign; raise again only if seen in OV-R3 |

Everything else open is under **Parked ideas** in the roadmap.
