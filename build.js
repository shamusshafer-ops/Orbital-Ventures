#!/usr/bin/env node
// Orbital Ventures build. Zero dependencies; run as `node build.js`.
//
// The game lives in src/*.js (7 plain classic-script modules loaded in the
// order below into one shared global scope) plus src/shell.html (the page
// template with the whole <script> block replaced by <!-- OV:SCRIPTS -->).
//
// Outputs:
//   orbital-ventures.html  release: one inline <script> = modules concatenated.
//                          <script>/</script> each on their own line so the
//                          test harness's awk extraction keeps working.
//   build/game.js          the bare concatenated script body, for the harness.
//   index.html             dev page: one <script src="src/X.js"> per module,
//                          same order, same template — so dev and release
//                          can't drift structurally.
//
// MODULES is the single order source of truth.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const MODULES = [
  'data.js', 'fuels.js', 'pick.js', 'parts.js', 'sim.js', 'ascent.js', 'flight-model.js', 'wind.js', 'flight-body.js', 'orbit.js', 'suborbit.js', 'part-tech.js', 'lander.js', 'landing.js', 'landing-view.js', 'lander-shop.js', 'joints.js', 'outside.js', 'steering.js', 'craft.js', 'module.js', 'habitat.js', 'leases.js', 'supply.js', 'craft-shop.js', 'module-shop.js', 'outpost-art.js','outpost-plan.js', 'engineering.js', 'trips.js', 'reorganization.js', 'save.js', 'shell.js', 'navball.js', 'flight-map.js', 'entry.js', 'shield.js', 'capsule.js', 'earth-ground.js', 'earth-clouds.js', 'orbit-fly.js', 'heat.js', 'air.js', 'free-flight.js', 'rcs-fuel.js', 'orbit-dock.js', 'refuel.js', 'walk.js', 'orbit-view.js', 'heat-view.js', 'air-view.js', 'stage-view.js', 'stage-home-view.js', 'home-hand.js', 'splash.js', 'splash-view.js', 'world.js', 'world-view.js', 'world-plan.js', 'decay.js', 'stage-fall.js', 'stage-home.js', 'slow-star.js', 'launch-orbit.js', 'moon-trip.js', 'planet-trip.js', 'moon-flight.js', 'planet-flight.js', 'job-trip.js', 'planet-hand.js', 'deep-hand.js', 'moon-hand.js', 'own-trip.js', 'own-far.js', 'skim.js', 'moon-land.js', 'mars-land.js', 'ship.js', 'fairing.js', 'release.js', 'status.js', 'throttle.js', 'hand.js', 'flight.js', 'render.js', 'plume.js', 'rcs.js', 'cape-site.js', 'cape-life.js', 'gpu-warm.js', 'departments.js', 'pages.js', 'company-pages.js', 'trip-page.js', 'ledger.js', 'clients.js', 'commercial.js', 'race.js', 'capital.js', 'fleet.js', 'record.js', 'comeback.js', 'wire.js', 'look-back.js', 'revisions.js', 'testing.js', 'production.js', 'delegation.js', 'career.js', 'rescue.js', 'quiet.js', 'knock.js', 'recovery.js', 'attention.js', 'bench.js', 'hangar-parts.js', 'vehicle-mesh.js', 'separation.js', 'fall-film.js', 'flight-info.js', 'readouts.js', 'moonlets.js', 'ways.js', 'maps.js', 'ice.js', 'lakes.js', 'relief.js', 'boulders.js', 'touch.js', 'airbag.js', 'descent.js', 'ground.js', 'descent-view.js', 'skim-view.js', 'endure.js', 'rise.js', 'ground-view.js', 'rise-view.js', 'findings.js', 'footprints.js', 'spot.js', 'goals.js', 'planner.js', 'hangar.js', 'hangar-build.js', 'hangar-outside.js', 'autobuild.js', 'hangar-one.js', 'part-info.js', 'main.js',
];
// 2K equirectangular maps are embedded as data URLs in both browser artifacts. The release is
// routinely opened as file://, where Firefox may deny Three.TextureLoader's separate image fetches
// and leave its black placeholder texture on-screen. Keeping the source JPEGs in assets/ preserves
// attribution/auditability; embedding makes the browser builds self-contained and reliable.
const MAP3D_TEXTURE_FILES = {
  sun:'texture-sun.jpg', mercury:'texture-mercury.jpg', venus:'texture-venus.jpg', earth:'texture-earth-daymap.jpg',
  moon:'texture-moon.jpg', mars:'texture-mars.jpg', jupiter:'texture-jupiter.jpg', saturn:'texture-saturn.jpg',
  uranus:'texture-uranus.jpg', neptune:'texture-neptune.jpg', pluto:'texture-pluto.jpg', charon:'texture-charon.jpg',
  // Flight Earth set (cinematic launch): 4K day / night lights / clouds downscaled from the 8K Solar System Scope
  // maps, plus the 2K ocean mask (its specular map). The 2K `earth` skin above stays for the Solar Map and Low preset.
  earth_day8k:'texture-earth-day-8k.jpg', earth_night:'texture-earth-lights.jpg', earth_clouds:'texture-earth-clouds-4k.jpg', earth_water:'texture-earth-water-8k.png',
};
// Cape's locally packaged material maps follow the same file://-safe route as the solar maps.
// The generated PNGs are project assets, with their provenance recorded in assets/CREDITS.md.
const CAPE3D_TEXTURE_FILES = {cape_ground:'cape-ground-albedo.png',cape_pavement:'cape-pavement-albedo.png'};

// Match the marker independently of the checkout's line-ending style. Git may
// materialize shell.html with CRLF on Windows; generated script/tag lines use LF.
const PLACEHOLDER = '<!-- OV:SCRIPTS -->';

function read(p) { return fs.readFileSync(p); }

function embeddedTextureScript(root) {
  const data = {};
  for (const [id, name] of Object.entries({...MAP3D_TEXTURE_FILES,...CAPE3D_TEXTURE_FILES})) {
    const file = path.join(root, 'assets', name);
    const mime=name.endsWith('.png')?'image/png':'image/jpeg';
    if (fs.existsSync(file)) data[id] = `data:${mime};base64,${read(file).toString('base64')}`;
  }
  if (!Object.keys(data).length) return Buffer.alloc(0); // fixture builds and texture-less forks stay valid
  return Buffer.from(`<script>window.__OV_TEXTURE_DATA__=${JSON.stringify(data)};</script>\n`);
}

function inlineVendor(html, root) {
  const out = []; let at = 0;
  for (const tag of html.toString('latin1').matchAll(/<script src="(vendor\/[\w.-]+)"><\/script>/g)) {
    out.push(html.slice(at, tag.index), Buffer.from('<script>'), read(path.join(root, tag[1])), Buffer.from('</script>')); at = tag.index + tag[0].length;
  }
  out.push(html.slice(at)); return Buffer.concat(out);
}

// Compute every generated artifact without changing the filesystem.
function createBuildArtifacts(root = ROOT) {
  const src = path.join(root, 'src');
  // No separator: modules are exact line-range slices whose concatenation
  // reproduces the original inline script byte-for-byte.
  const body = Buffer.concat(MODULES.map((m) => read(path.join(src, m))));
  const shell = read(path.join(src, 'shell.html'));
  const idx = shell.indexOf(PLACEHOLDER);
  if (idx === -1) throw new Error('placeholder not found in src/shell.html');
  const before = shell.slice(0, idx);
  let afterIdx = idx + Buffer.byteLength(PLACEHOLDER);
  if (shell[afterIdx] === 13) afterIdx++; // CR in CRLF
  if (shell[afterIdx] === 10) afterIdx++; // LF
  const after = shell.slice(afterIdx);
  // Blender art: plain scripts, so they load from file:// and are inlined in the release. In order: the launch site, the bench part
  // pictures, the Moon landing's cockpit and ground, and the parts of the lander, rocket-outside, satellite and station workshops.
  const kits = ['cape-models.js', 'part-art.js', 'landing-art.js', 'lander-kit.js', 'rocket-kit.js', 'craft-kit.js', 'station-kit.js', 'outpost-kit.js', 'ship-kit.js', 'fairing-kit.js', 'release-kit.js', 'mars-kit.js', 'suit-kit.js', 'ground-map-moon.js', 'ground-map-mars.js', 'ground-map-mercury.js', 'ground-map-venus.js', 'ground-map-pluto.js', 'ground-map-charon.js', ...Array.from({length:10}, (_, k) => `earth-ground-${k}.js`)].filter((f) => fs.existsSync(path.join(root, 'assets', f)));
  const kitScript = Buffer.concat(kits.flatMap((f) => [Buffer.from('<script>'), read(path.join(root, 'assets', f)), Buffer.from('</script>\n')]));
  const textureScript = embeddedTextureScript(root);
  const scriptBlock = Buffer.concat([Buffer.from('<script>\n'), body, Buffer.from('</script>\n')]);
  // Phaser and Three.js go inside the release, so it needs no internet connection.
  const beforeRelease = inlineVendor(before, root);
  const releaseHtml = Buffer.concat([beforeRelease, textureScript, kitScript, scriptBlock, after]);
  const devTags = Buffer.from(kits.map((f) => `<script src="assets/${f}"></script>\n`).join('') + MODULES.map((m) => `<script src="src/${m}"></script>`).join('\n') + '\n');
  // Tier 0.1 (2026-08-04): the dev build doesn't carry the file://-safety constraint the release build
  // does (embeddedTextureScript's comment above explains why the release needs it) — index.html is run
  // from a folder that already has assets/ sitting right next to it, so map3dPhotoTexture/cape3dTexture's
  // existing plain-URL fallback (MAP3D_TEXTURE_ASSET/CAPE3D_TEXTURE_ASSET) covers it with no code change.
  const devHtml = Buffer.concat([before, devTags, after]);

  return [
    { name: 'orbital-ventures.html', path: path.join(root, 'orbital-ventures.html'), contents: releaseHtml },
    { name: 'build/game.js', path: path.join(root, 'build', 'game.js'), contents: body },
    { name: 'index.html', path: path.join(root, 'index.html'), contents: devHtml },
  ];
}

function findStaleArtifacts(artifacts) {
  return artifacts.filter((artifact) => {
    try {
      return !read(artifact.path).equals(artifact.contents);
    } catch (error) {
      if (error.code === 'ENOENT') return true;
      throw error;
    }
  });
}

function writeBuildArtifacts(artifacts) {
  for (const artifact of artifacts) {
    fs.mkdirSync(path.dirname(artifact.path), { recursive: true });
    fs.writeFileSync(artifact.path, artifact.contents);
  }
}

function main() {
  const artifacts = createBuildArtifacts();
  if (process.argv.includes('--check')) {
    const stale = findStaleArtifacts(artifacts);
    if (stale.length) {
      console.error('generated artifacts are stale or missing:');
      stale.forEach((artifact) => console.error(`  ${artifact.name}`));
      process.exitCode = 1;
      return;
    }
    console.log('build parity ok');
    return;
  }

  writeBuildArtifacts(artifacts);
  console.log('build ok:');
  console.log('  orbital-ventures.html', artifacts[0].contents.length, 'bytes');
  console.log('  build/game.js        ', artifacts[1].contents.length, 'bytes');
  console.log('  index.html           ', artifacts[2].contents.length, 'bytes');
}

if (require.main === module) main();

module.exports = { MODULES, createBuildArtifacts, findStaleArtifacts, writeBuildArtifacts };
