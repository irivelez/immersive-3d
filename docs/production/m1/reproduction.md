# Reproduce the 36 m hall

Use the pinned Linux Blender 5.2.6 and an existing GPU farm. Blender never
runs on the shared Mac. Use the pinned Node from `.node-version` for the
browser and the locked workspaces from `./scripts/setup`. In a managed clone,
prefix Node and npm commands with `fnm exec --using=24.23.0` and set
`npm_config_cache="$PWD/.bridge/npm-cache"`.

## Make the references and the bake

On a studio checkout commit and push first, then run the shell lines below
with `studio/farm/run`. In a managed clone `.bridge/farm run` commits and
pushes first. Managed examples below assume all jobs run on the same pod.
They use the studio's shared, hash-checked review scan cache. No npm package
or system library is installed into the farm image.

```sh
.bridge/farm run 'set -e; export AX_MATERIALS_STRICT=1; python3 studio/scripts/fetch_assets.py --preset review --verify --strict; "$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 -P studio/bake/compare-views.py -- --out "$OUT" --up'
```

Use the returned job name for REF below. The first command builds S5 with
dressing once, meters it, renders the entrance, then moves only the camera
to [bay 15](../../../studio/bake/mid.json) and optionally to the S6 pose.
It records lens, height, exposure, white balance, look, finish settings and
reference image hashes in `views.json`. A fingerprint covers the studio code, material
calibration, scan manifest, shots, dimensions and Blender pin. Both sides of
a new comparison must have the same fingerprint and texture resolution. A plain S6 review would build and
meter a different scene. To regenerate Cycles frames from an existing bake,
add `--bake /workspace/out/BAKE` to the reference command.

```sh
.bridge/farm run 'set -e; export AX_MATERIALS_STRICT=1; ref=/workspace/out/REF; python3 studio/scripts/fetch_assets.py --preset review --strict; "$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 -P studio/bake/bake.py -- --out "$OUT" --views "$ref/views.json" --focus 15 --focus-size 2048 --marble-size 2048 --fine-shafts --grain --reading --size 3840 --page-bays 8 --margin 2 --samples 512'
```

BAKE is the returned job name. Write the packed files directly into
`$OUT` so the bridge retrieves the walk in this job. Each individual file
in the measured export fits the farm's 40 MB limit. Check the returned
copy before reusing the remote files at `/workspace/out/BAKE`.

```sh
fnm exec --using=24.23.0 node studio/bake/verify.mjs studio/out/farm/BAKE
.bridge/farm run 'BAY_VERIFY=1 BAY_REVIEW_ONLY=1 bash studio/bake/compare-farm.sh /workspace/out/BAKE /workspace/out/REF "?tier=auto"'
```

The comparison job returns camera metrics, JPEGs and `verification.json`.
Keep those with the original `bay.json` from BAKE. The Vite build copies
only the manifest and the files it lists, even when logs share the directory.

To repack a previous bake without rendering, run
`python3 studio/bake/pack.py /workspace/out/BAKE /workspace/NEW_DIRECTORY` on
the farm. The destination must be new. The command verifies the source
digests and only copies files named in the manifest. New bakes already do
this packing. On a fresh worker regenerate the bake. A camera or studio change invalidates
prior matches. For faster development use `--only hall` on **both** commands, omit `--reading`, use
`--samples 48` on the reference and `--samples 16` on the bake. A short run
has visible sampling noise, especially on the fluted shafts and mouldings.

- `--focus 15` cuts at 78.3 and 83.7 m, half a bay either side of the central
  pair. With regular pages the entrance gets its own high-density map too.
  Other pages have square widths scaled by the square root of their length
  fraction and rounded up to multiples of 256. Inspect each actual extent,
  density, coverage and padded area under `pages` in the manifest.
- `--fine-shafts` keeps the more detailed flute cuts on this pair.
  `--reading` bakes both nave desk sets on one page. Choose a station
  with reading furniture in S5 or omit that option. `--grain` adds high-frequency
  detail from the four studio scans.
- `--marble-size 2048` adds a close-range luminance layer for both column
  bases and lower drums on the focal page. Omit it to use paired maps only.
- `--raw` skips the HDR denoiser. `--project` projects the source geometry
  onto the receivers through a 4 mm cage. This is a diagnostic and can miss
  distant columns replaced by the studio's cheaper geometry.
- The bake reads review textures at 2k. Check the resolved scan IDs and
  sizes in `scans`, linked to the [CC0 records](../../../studio/assets/manifest.json).
  Keep the baked maps, scans, full-resolution PNGs and server logs out of Git.

## Inspect the materials at four additional cameras

To test the entrance masonry, polished bands and bronze lattice separately,
make the following companion set from the same S5 meter. All cameras are
at 1.60 m. The grille uses a long lens to see individual bars. Their
[locations and lenses](../../../studio/bake/details.json) are shared with the
viewer. Set REF to the new companion job for this comparison only.

```sh
.bridge/farm run 'set -e; export AX_MATERIALS_STRICT=1; python3 studio/scripts/fetch_assets.py --preset review --strict; "$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 -P studio/bake/compare-views.py -- --out "$OUT" --bake /workspace/out/BAKE --details --samples 192'
```

Use `?view=courses` for the limestone alone, `?view=ashlar` to include the
bronze door, `?view=paving` for the dark bands and `?view=grille` for the
far window.
These additional scores are separate from the two principal eye-level views.

## Compare a shader change without rebaking

```sh
.bridge/farm run 'BAY_VERIFY=1 BAY_REVIEW_ONLY=1 bash studio/bake/compare-farm.sh /workspace/out/BAKE /workspace/out/REF "?tier=auto"'
.bridge/farm run 'BAY_ASSETS=/workspace/out/BAKE bash studio/bake/compare-farm.sh --check'
```

Omit the query for direct-to-full captures. Put `BAY_TOUCH=1` before
`bash` with the automatic tier to exercise the coarse pointer plan at the
same pixel dimensions. The runner checks the actual media query in Chromium.
It reports time to submit the first draw and time until refinement settles
in this software renderer. Neither measures a physical device's frame rate. Omit `BAY_REVIEW_ONLY=1` for
lossless PNGs and exact differences. The script builds the production entry
once, runs portable Chromium 158 and SwiftShader, and rejects failed requests,
camera or exposure mismatches, wrong image sizes and browser errors. Each
metrics JSON records its actual backend, transfer sizes, image hashes, full
frame mean absolute error, RMS and signed bias in display RGB levels. The
regional rectangles have fixed pixel coordinates. Only the labelled third
panel has 3× gain. Software rendering validates the path and gives no evidence
of laptop or phone frame rates.

## Verify and walk locally

With a complete returned export, point BAY_ASSETS at the directory containing
both `bay.json` and its files. The default is `studio/out/bay`.

In the original working copy `studio/out/m1-local` contains all 26 files
of the material study. Their hashes match the manifest from
`astra-140121-25957`. Substitute that folder for `farm/COMPLETE_JOB` to
walk the earlier geometry with the current viewer. This export predates
the focal desk lighting and the column repair, so it retains 145 normal
warnings. The photo pairs are also available offline there at
`studio/out/m1-review/index.html`. Neither folder travels with Git.
Use the farm recipe for a new checkout or to verify the latest exporter.

```sh
export BAY_ASSETS="$PWD/studio/out/farm/COMPLETE_JOB"
node studio/bake/verify.mjs "$BAY_ASSETS"
npm exec -- vite --config apps/web/vite.bay.config.mjs
```

Open `/bay.html`. Walk with WASD, arrows or the thumbstick. Drag to look,
use Page Up and Page Down to tilt, Home to level. The visitor starts at the
S5 eye height. `?view=mid` starts at the central column and `?view=up` looks
through the clerestory. `?capture=1` locks the camera, sets DPR 1, hides
the touch overlay and selects the full tier unless another tier is explicit.

Use `?tier=preview` to hold every coarse page and `?tier=auto` for the walk.
Toggle view-path scattering, the planar reflection or the lens pass with
`air=0`, `reflection=0` and `finish=0` respectively. Surface GI remains baked.
Inspect `window.__bay` after the first draw. Automatic mode sets `ready` when
the requested refinements have settled. Check `failed` as well.

```sh
node studio/bake/compare.mjs auto "$PWD/studio/out/farm/REF" studio/out/comparison
node --test studio/bake/compare.test.mjs
python3 -m unittest studio.bake.test_atlas studio.bake.test_partition studio.bake.test_geometry studio.bake.test_compact studio.bake.test_source_id studio.bake.test_projection studio.bake.test_tiles studio.bake.test_detail studio.bake.test_dressing studio.bake.test_pack studio.bake.test_grain
npm run check
npm exec -- vite build --config apps/web/vite.bay.config.mjs
```

The comparison accepts a server URL ending in `bay.html` in place of `auto`.
Run `python3 -m compileall -q studio/bake` before starting a farm job to
catch syntax errors even in modules that import Blender. To compare texture
axis handling against the native renderer, run the following farm check.

```sh
.bridge/farm run '"$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 -P studio/bake/check-projection.py'
```

With BAY_ASSETS set, the checks include a live WebGL walk, decoder delivery,
reflection and page refinement. The static build emits `studio/out/web-bay`.
Without a manifest it emits a shell with a missing-bake message. Serve the
whole output folder over HTTP. For rollback restore the previous folder,
worker, maps and manifest together. The main browser entry, public files and
portable build are independent.
