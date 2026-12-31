# Rocket detail v1 • Claude integration notes

**Ready for review, 31 December 2026.** Baseline [9cb5b33](https://github.com/shamusshafer-ops/Orbital-Ventures/commit/9cb5b33378d31dbfae90c2422d2b7ddde4ee7402). This is the corrected edition. All 31 exterior thumbnails were rendered separately after fixing overlapping Blender collections. The package is inactive until selected changes are applied.

| Select | Contents | Destination |
| --- | --- | --- |
| Artwork | 26 bench pictures in part-art.js, 31 exterior meshes and thumbnails in rocket-kit.js, six fairing and mount pieces in fairing-kit.js | Three matching files in assets/ |
| Optional live rendering | [renderer.patch](renderer.patch) adds engine profiles and plumbing, tank lines, booster joints, capsule hatch, tower and structural details | Drawing section of src/hangar-parts.js, shared by hangar and flight |
| Optional development tools | [tooling.patch](tooling.patch) includes Blender sources, thumbnail isolation check and mesh counter | tools/blender/ and tools/rocket-budget.js |

**For an artwork-only update, stop after the three asset files and run the checks.** Procedural engines, stage bodies and capsules in 3D require the separate renderer change. Review the shared lander kit exporter before adopting the tooling. No Blender installation is needed to use the supplied assets.

## Try it without touching ongoing work

Run from the repository root in a full Git clone, using a fresh directory and branch name. Read the latest PASSON.md and CLAUDE.md before integration.

```sh
git fetch origin main graphics/rocket-detail-v1
git worktree add -b review/rocket-detail-v1 ../ov-rocket-review origin/main
cd ../ov-rocket-review
D=graphics/rocket-detail-v1
git restore --source=origin/graphics/rocket-detail-v1 --worktree -- "$D"
node "$D/stage-assets.cjs"
node "$D/stage-assets.cjs" --apply
```

The helper checks all three destinations before copying and leaves changes unstaged. If an asset has diverged, preserve new IDs, thumbnails, material ordering, mesh groups and dimensions. Reconcile by ID and review the result instead of forcing a file replacement. Check for changes in the part definitions and loaders even if the file check passes.

To try the other pieces independently, use the applicable command below. If a patch conflicts, port only its visual changes to current code. Keep the current layout calculations, node positions, heat effects and staging logic.

```sh
git apply --check "$D/renderer.patch" && git apply "$D/renderer.patch"
git apply --check "$D/tooling.patch" && git apply "$D/tooling.patch"
```

## Verify the selection

```sh
node build.js
node tests/test-part-art.js
for suite in outside fairing hangar hangar-build vehicle-mesh separation; do
  cat tests/harness.js build/game.js "tests/test-$suite.js" | node || exit 1
done
git diff --stat
```

With tooling installed, run `node tools/rocket-budget.js` and compare against the same script with a directory containing the three baseline files hangar-parts.js, rocket-kit.js and fairing-kit.js as its argument. Before integration, inspect the exterior palette, attach and detach parts, rotate and zoom the stack, then fly through booster separation, fairing release and crew escape. Check frame times on real hardware. Stage only the chosen runtime files and reviewed generator changes. Leave the review directory untracked in the integration worktree.

## Evidence and limits

The combined artwork and renderer reduced flight geometry in six reference builds by about 8–20% with unchanged material batch counts. The crew capsule itself grew by 160 triangles. These are geometry counts, not measured FPS. The asset-only selection has different costs. The corrected exterior kit passed 55 exterior and 41 vehicle mesh checks. All 63 image pairs were visually inspected. Browser performance and interaction still need a live check.

| Flight example | Before | Combined | Batches |
| --- | ---: | ---: | ---: |
| Early A-4 | 18,734 | 15,154 | 33 |
| Crew and tower | 6,292 | 5,792 | 24 |
| Two boosters | 25,734 | 20,610 | 51 |
| Heavy lift | 36,270 | 29,106 | 73 |
| Eight engines | 7,690 | 7,066 | 12 |
| 16 exterior parts | 32,794 | 27,298 | 72 |

## Visual review

Each adjacent pair runs from original on the left to revised on the right. Open the sheets at full size to inspect small details.

### Exterior attachments
![31 exterior pairs](exterior.jpg)

### Fairings and payload mount
![6 fairing pairs](fairings.jpg)

### Bench pictures
![26 bench pairs](bench.jpg)
