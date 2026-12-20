# Reproduce the S5 bake

Use the pinned Blender 5.2.6 Linux farm image. The code uses the Python and native
libraries that ship in that image. Do not run Blender on the shared Mac.

## Render on the farm

On a normal studio checkout, commit and push the change before using
`studio/farm/try` and `studio/farm/run`. In a managed clone substitute
`.bridge/farm try` and `.bridge/farm run`, which commit and push first.

```sh
studio/farm/try S5_reveal review
studio/farm/run '"$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 -P studio/bake/bake.py -- --out "$OUT" --focus 1 --size 1024 --focus-size 768 --margin 3 --samples 64'
```

The small bake is a smoke test. Keep its results together under `studio/out/`.
The detailed bake uses these settings. Allow for a queue and a longer timeout on
a shared GPU. In a managed clone the bridge supplies its own timeout.

```sh
FARM_TIMEOUT=4500 studio/farm/run '"$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 -P studio/bake/bake.py -- --out "$OUT" --focus 1 --focus-size 1536 --size 3072 --page-bays 8 --margin 6 --samples 1536'
```

A full bake rebuilds the same modules as the review shot, including its portals, sky disc,
haze and exposure meter. The reference need not be rebaked after viewer-only changes.
If the material library needs scans, run its studio fetch step for the review preset on the
farm first. The blockout has no external art dependencies.

- Without `--focus` or `--page-bays`, the entire hall shares a single atlas. The page
  at `--focus 1` runs from 2.7 to 8.1 metres, centred on the first column pair.
  The camera starts in this bay. The leading half-bay and the rest are separate pages.
- `--page-bays 4` adds cuts every four bays, midway between columns. `--size` sets
  the target square width for a whole hall. Shorter pages use a width scaled by the
  square root of their length fraction, rounded up in 256-pixel steps. The focus
  page always uses `--focus-size`. Keep enough room for twice the margin per chart.
- `--detail 0` uses the studio's cheaper geometry. `--raw` disables the HDR denoiser.
  Neither switch reproduces a filtered review bake. Inspect `bay.json` for the actual
  shot EV, geometry counts, coverage, pixels per metre and per-file hashes.
- One page must fit in a single texture. On a packing failure lower detail, shorten the
  page or raise the atlas size. Do not zero the padding. Recheck the per-file bridge
  limit and device budgets after changes.

## Inspect and serve

At the repository root with Node 24.23.0 and the locked workspaces installed,
set `BAY_ASSETS` to the absolute directory that contains the returned `bay.json`.
The default is `studio/out/bay`. In a managed clone keep the npm cache in
`$PWD/.bridge/npm-cache` and prefix Node and npm commands with `fnm exec --using=24.23.0`.

```sh
export BAY_ASSETS="$PWD/studio/out/farm/BAKE_JOB"
node studio/bake/verify.mjs "$BAY_ASSETS"
npm exec -- vite --config apps/web/vite.bay.config.mjs
```

Open `/bay.html`. Use WASD or the thumbstick to walk, drag to look, arrows to turn
or walk, Page Up and Page Down to tilt, and Home to level. There is no camera drift
or animation loop drawing unchanged frames. The collision proxy covers the walls and
plinths. The square clearance is conservative near the round blockout bases.

`?tier=preview` holds the coarse maps. `?tier=full` loads the detailed maps directly.
`?air=0` switches off view-path scattering, and `?reflection=0` disables the planar pass.
These switches leave lighting already integrated by Cycles on the surfaces intact.
`?capture=1` locks the camera, sets DPR 1, skips the touch overlay and selects full maps
unless a tier was requested. The diagnostic `window.__bay` object is set after drawing.
Use `?view=up` to check the shafts from the S6 pose under the original S5 light.

For a static folder use `npm exec -- vite build --config apps/web/vite.bay.config.mjs`.
Serve `studio/out/web-bay` over HTTP. When there is no manifest the command builds only
a shell, and visiting it explains the missing bake. The bay build copies only listed
assets. It does not use or replace the main entry, public folder or offline bundle.
For rollback, restore the previous complete static folder, including its own manifest,
worker and assets. Do not mix atlas files across revisions.

## Capture and test

```sh
node studio/bake/compare.mjs auto "$PWD/studio/out/farm/REFERENCE_JOB/S5_reveal.jpg" studio/out/comparison
python3 -m unittest studio.bake.test_atlas studio.bake.test_partition
npm run check
```

The capture builds and serves a temporary production folder. To test an existing
server, replace `auto` with its full URL ending in `/bay.html`. Either accepts query parameters.
The script checks for a live WebGL 2 context and a 1920 × 1080 drawing buffer, rejects
browser errors, and saves the browser PNG, exact absolute difference PNG, labelled JPEG
and metrics JSON. Only the small JPEG belongs in Git. With `BAY_ASSETS` set the test
suite also walks the actual export and checks progressive refinement.

For the second comparison, change only the pose and lens. An ordinary S6 review
would meter again and could build a different module set. The exposure below
holds the measured S5 blockout value to five decimal places. After a lighting or
geometry change, use the new value in `bay.json`.

```sh
studio/farm/try S5_reveal review -- --set 'camera.pos=[1.5,58.0,1.6]' --set 'camera.look_at=[-4.5,76.0,30.0]' --set camera.focal=18 --set exposure=-0.62668
node studio/bake/compare.mjs 'auto?view=up' "$PWD/studio/out/farm/UP_JOB/S5_reveal.jpg" studio/out/clerestory
```

If local Chromium cannot launch, these lines run inside a farm job. Replace the two IDs
with jobs still present on that pod. The runner uses temporary project files, verifies
two pinned Linux archives and never installs system packages.

```sh
studio/farm/run 'bash studio/bake/compare-farm.sh /workspace/out/BAKE_JOB /workspace/out/REFERENCE_JOB/S5_reveal.jpg'
studio/farm/run 'bash studio/bake/compare-farm.sh /workspace/out/BAKE_JOB /workspace/out/UP_JOB/S5_reveal.jpg "?view=up"'
studio/farm/run 'BAY_ASSETS=/workspace/out/BAKE_JOB bash studio/bake/compare-farm.sh --check'
```

The browser is portable Chromium from `@sparticuz/chromium` with SwiftShader. This is
evidence for the browser path and image comparison only. Measure frame time and loading
on physical devices before deciding performance tiers.
