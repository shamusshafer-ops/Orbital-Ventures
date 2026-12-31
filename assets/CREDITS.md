# Celestial texture attribution

The packaged `texture-*.jpg` maps are the 2K equirectangular Solar System Scope texture set by Solar System Scope, obtained through Wikimedia Commons. They are used for the Sun; Mercury; Venus; Earth; Earth's Moon; Mars; Jupiter; Saturn; Uranus; and Neptune.

- Source: https://commons.wikimedia.org/wiki/Category:Solar_System_Scope
- Creator: Solar System Scope
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- License text: https://creativecommons.org/licenses/by/4.0/

The maps are loaded locally from `assets/` at runtime and wrapped directly over their respective Three.js spheres.

# Cape 3D material textures

`cape-ground-albedo.png` and `cape-pavement-albedo.png` are original, project-owned seamless albedo textures generated with OpenAI's built-in image generation tool on 2026-07-18. They contain no third-party source imagery and are packaged locally for the Cape 3D scene.

- Ground prompt: seamless top-down coastal Florida scrub and pale sandy soil; neutral lighting and no baked shadows.
- Pavement prompt: seamless top-down weathered launch-pad concrete and charcoal asphalt; neutral lighting and no painted markings.

# Roboto Condensed (UI typeface)

`roboto-condensed-subset.woff2` is a subsetted build of Roboto Condensed, a variable font
(weight axis 100-900, no width axis) designed by Christian Robertson for Google.

- Source: https://github.com/google/fonts/tree/main/ofl/robotocondensed
- Copyright: Copyright 2011 Google Inc. All Rights Reserved.
- License: SIL Open Font License, Version 1.1
- License text: https://scripts.sil.org/OFL (the OFL permits bundling, subsetting, and
  redistribution as part of a larger software project, provided the font is not sold on its own)

Subsetted with fonttools (`pyftsubset`) to Basic Latin, Latin-1 Supplement, the specific
typographic punctuation the UI renders (en/em dash, curly quotes, bullet, ellipsis), the Greek
letters used inline as physics notation (Δv, γ, θ, etc.), and subscript digits — 459 glyphs,
78KB. Icon/dingbat Unicode ranges (arrows, warning signs, checkmarks) are intentionally excluded:
no text face carries them, so they already render via the system emoji font regardless of which
webfont is active. The subsetted file is embedded as a `data:` URI directly in the `@font-face`
rule in `src/shell.html` — the same pattern `build.js`'s `embeddedTextureScript()` uses for the
planet/Cape textures above, and for the same reason: the release build is opened via `file://`,
where Firefox can block a separately-fetched sub-resource, and a `data:` URI has no fetch to
block. This also means the font ships identically in both `orbital-ventures.html` (release) and
`index.html` (dev) with no separate build-step wiring, since both share `src/shell.html`.

## Ground and sea from above (2026-12-27)

`earth-ground-0.js` to `earth-ground-9.js` (800 tiles, 43200×21600 in all, WebP in base64), `texture-earth-day-8k.jpg` and
`texture-earth-water-8k.png` are made by `tools/earth_tiles.py` from NASA's "Blue Marble: Next Generation", July 2004,
at 500 m a pixel (`world.topo.200407.3x21600x21600.*.jpg`; the version with the sea floor only helps to tell water from land).

- Credit: NASA Earth Observatory, Blue Marble Next Generation by Reto Stöckli, NASA GSFC
- Obtained from https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/
- License: NASA imagery, free to use with credit
- Changes: halved in size, cut into tiles, re-encoded; a water mask was worked out from the two versions.

## Flight Earth maps (2026-11-17)

`texture-earth-clouds-4k.jpg` is a 4096×2048 downscale (two-step high-quality resample, converted to grayscale) of Solar
System Scope's 8K Earth clouds map. `texture-earth-ocean-2k.png` is the Solar System Scope 2K Earth specular map converted
losslessly to an 8-bit grayscale PNG (white = water). The game no longer loads it; `tools/earth_tiles.py` uses it to find lakes.

- Author: Solar System Scope (https://www.solarsystemscope.com/textures/)
- Obtained from Wikimedia Commons: `File:Solarsystemscope texture 8k earth clouds.jpg`, `…2k earth specular map.tif`
- License: Creative Commons Attribution 4.0 International (CC BY 4.0) — https://creativecommons.org/licenses/by/4.0/
- Changes: resized, re-encoded (JPEG/PNG), clouds desaturated, specular map converted to grayscale.

## City lights (2026-12-27)

`texture-earth-lights.jpg` (13500×6750, grayscale) is made from NASA's "Black Marble" 2016 colour composite,
`BlackMarble_2016_3km.jpg`. It replaced the Solar System Scope night map.

- Credit: NASA Earth Observatory images by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román, NASA GSFC
- Obtained from https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/
- License: NASA imagery, free to use with credit
- Changes: the moonlit land was taken out so only the lights remain, converted to grayscale, re-encoded.

## Bench part pictures (2026-12-21)

`part-art.js` holds one picture of each Design Bench part (engines, tanks, adapters, decoupler, nosecone, solids, capsule,
guidance section). They are original models made for this project in Blender by `tools/blender/parts.py` (studio, materials,
shapes) and `part_models.py` (the parts); no third-party meshes or images. To rebuild:
`blender -b --factory-startup -P tools/blender/parts.py -- --samples 128` (add part names, e.g. `-- engine_f1,tank_std`, to redo
only some, or `--blend C:\path\parts.blend` to save an editable copy). Then run `node build.js`.

## Launch-site models (2026-12-21)

`cape-models.js` holds the pad complex, campus buildings, vehicles and near trees. They are original models made for
this project in Blender by the scripts in `tools/blender/` (no third-party meshes). The raised lettering uses Blender's
built-in font. To rebuild after editing a script:
`blender -b --factory-startup -P tools/blender/export.py` (add `-- vab,mount` to redo only some models, or
`-- --blend C:\path\kit.blend` to also save an editable copy). Then run `node build.js`.

## Moon landing art (2026-12-25)

`landing-art.js` holds the cockpit, the lander, the lunar ground, its boulders and the lander's shadow. All of it is made from nothing by
`tools/blender/landing/cockpit.py`, `lander.py` and `moon.py` (Blender 5.3, Cycles) and packed by `pack.py`. No outside images or models.

## Libraries (2026-12-25)

`vendor/phaser.min.js` is Phaser 3.90.0 and `vendor/three.min.js` is three.js 0.185.1, both MIT. Each file opens with its licence.
Three.js was converted from `three.module.js` with `esbuild --bundle --format=iife --global-name=__OV_THREE__ --minify`.

## Lander parts (2026-12-25)

`assets/lander-kit.js` was modelled for this game in Blender with `tools/blender/landing/lander_kit.py`.

## Rocket parts (2026-12-25)

`assets/rocket-kit.js` was modelled for this game in Blender with `tools/blender/landing/rocket_kit.py`.

## The astronaut (2026-12-28)

`assets/suit-kit.js` was modelled for this game in Blender with `tools/blender/landing/suit_kit.py`. The second suit (2026-12-30) follows reference pictures supplied by the owner; no picture is used in the game.

## Measured ground: `ground-map-moon.js`, `ground-map-mars.js`, `ground-map-mercury.js`

Made with `tools/maps/` on 2026-12-31 from three height maps of the USGS Astrogeology Science Center, all in the public domain, from `https://planetarymaps.usgs.gov/mosaic/`:

- Moon: LRO LOLA global LDEM, 118 m (`Lunar_LRO_LOLA_Global_LDEM_118m_Mar2014.tif`), NASA / GSFC / MIT
- Mars: MGS MOLA DEM, 463 m (`Mars_MGS_MOLA_DEM_mosaic_global_463m.tif`), NASA / JPL / GSFC
- Mercury: MESSENGER global DEM, 665 m (`Mercury_Messenger_USGS_DEM_Global_665m_v2.tif`), NASA / JHUAPL / Carnegie Institution of Washington / USGS

## Measured in part: `ground-map-venus.js`, `ground-map-pluto.js`, `ground-map-charon.js`, `texture-pluto.jpg`, `texture-charon.jpg`

Made with `tools/maps/fill.py` and `pack.js` on 2026-12-31 from maps of the USGS Astrogeology Science Center, in the public domain, from the same place:

- Venus: Magellan global topography, 4,641 m (`Venus_Magellan_Topography_Global_4641m_v02.tif`), NASA / JPL / MIT
- Pluto and Charon: New Horizons LORRI and MVIC heights and mosaics, 300 m (`Pluto_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif`, `Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif`, and the same for Charon), NASA / JHUAPL / SwRI / LPI
- Changes: made smaller, holes filled, invented hills where nothing was measured; the pictures are black and white in the source and were tinted after the published colour pictures
