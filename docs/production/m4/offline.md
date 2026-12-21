# M4 · Offline package and the size of each tier

Any built entry can be saved and run without a network: the visit, the M0 greybox and the photographic bay with its bake. Nothing here publishes anything. Hosting is decided with the owner first.

## Package a build

```sh
npm run build --workspace @immersive-3d/web                       # visit → apps/web/dist
npm run build:monumental --workspace @immersive-3d/web            # greybox → apps/web/dist-monumental
BAY_ASSETS=<bake folder> npx vite build --config apps/web/vite.bay.config.mjs   # bay → studio/out/web-bay

node apps/web/offline.mjs package --dir studio/out/web-bay --tier phone --out .scratch/m4/bay-phone
node apps/web/offline.mjs sizes --dir studio/out/web-bay          # the table below, for any build
```

`package` writes a new folder (never into an old one) holding:

- the entry and exactly the files of its tier. For the bay, `bake/` gets the first-frame set and the refinements the tier allows, chosen by the bay's own rule (focus page first, then manifest order, within the ceiling minus 1 MB for the viewer; the phone also skips light files over 12 MB and atlases over 2048).
- `delivery.js`, injected first in `<head>`. It picks the tier (`?tier=` or the probe in `apps/web/src/delivery/tiers.ts`) and saves the package once the scene has drawn or the network has been quiet for 2 s.
- `sw.js`, a service worker that precaches every listed file, checks its size and SHA-256 and serves it cache-first. The query string is ignored, so `bake/light.bin?v=…` and `bay.html?tier=phone` match. A new package gets a new cache, and older caches for the same path are deleted.
- `offline.json` (every file with its bytes and SHA-256), `serve.mjs` (Node built-ins only), `README.txt` and the licences (`Three-LICENSE.txt`, `OFL.txt` when the display face is used; `bake/bay.json` records each baked asset's source and licence).

The single-file `Alejandria.html` from `npm run offline` is unchanged. It remains the way to open the original visit straight from disk.

## Run it offline

**Laptop.** Run `node serve.mjs` inside the package, open the printed `127.0.0.1` address and wait for `<html data-offline="ready">`. The console says "Offline copy saved". Stop the server, switch Wi-Fi off and reload: the visit opens. Add `?offline=0` to skip saving, for example to time a cold load.

**Phone.** Run `node serve.mjs --lan` and open the LAN address on a phone on the same Wi-Fi. The visit runs and can be measured. It cannot be saved from a LAN address, because browsers allow service workers only on https or localhost. Saving on a phone waits for an https host.

**Checked here.** `tests/delivery-offline.spec.ts` packages the greybox, saves it, stops the server, goes offline and reloads it from the service worker, in under 10 s. A real bay package (Astra's 20 December bake, 27 files, 52.9 MB, at the phone tier) saved in 44 s on loopback under SwiftShader. It then reopened offline with its first frame in 0.8 s, against 5.6 s for the cold online load.

## Size of each tier

Sizes are file bytes. The modelled time uses compressed (gzip) transfer for text, files as they are for baked binaries, and the fixture profiles in [fixtures.json](../fixtures.json): desktop 20 Mbps with 30 ms, phone 4 Mbps with 100 ms. It is bandwidth plus one round trip: a floor that leaves out parsing, decoding and GPU upload.

**Bay.** The shell (HTML, 731 kB script, 126 kB decode worker, CSS and `delivery.js`) is **measured** from a shell-only build of `web/bake-pipeline` at `0b12d38`. The bake is **computed** from the newest manifest, farm job `astra-130615-31064` (21 December 13:07, 256 samples), because its files are not on this machine.

| Tier | First frame | Whole visit | Ceiling | Fits | Modelled first frame / whole | Target first frame |
| --- | --- | --- | --- | --- | --- | --- |
| desktop-high | 25.9 MB | 76.6 MB | 150 MB | yes | 10.1 s / 30.4 s (20 Mbps) | 2.5 s |
| desktop | 25.9 MB | 76.6 MB | 150 MB | yes | 10.1 s / 30.4 s (20 Mbps) | 2.5 s |
| phone | 25.9 MB | 56.6 MB | 60 MB | yes | 50.6 s / 112 s (4 Mbps) | 3.5 s |
| illustrated | 0.87 MB | 0.87 MB | 2 MB | yes | 0.6 s (4 Mbps) | 2.5 s |

- The phone takes the focal page's light (page 3, density 34.3) and three more, then leaves out `light-4.bin` (11.7 MB) and `light-5.bin` (8.4 MB) at the 60 MB ceiling. Both desktop tiers hold every file. They differ in resolution, shadows and residency, not in payload.
- The bay has no illustrated route yet. Its illustrated package is the shell alone, which reports the missing bake.
- Bakes vary from run to run. The 12:47 bake (`astra-123338-21108`, 128 samples) was 43.9 MB to the first frame and 109 MB in all (phone 54.4 MB). Rerun `sizes` on the bake that lands.

**Greybox and visit**, **measured** from builds of this branch. Every tier carries the same files:

| Entry | Files | Every tier | gzip transfer | Modelled first frame |
| --- | --- | --- | --- | --- |
| M0 greybox (`monumental.html`) | 4 | 0.58 MB | 0.16 MB | 0.1 s desktop, 0.4 s phone |
| Visit (`index.html`, without `Alejandria.html`) | 9 | 1.35 MB | 0.64 MB | 0.3 s desktop, 1.4 s phone |
| Visit, single file `Alejandria.html` | 1 | 1.42 MB | — | opened from disk, outside the package |

## The bay misses the first-frame target

The bay draws nothing until its whole first-frame set has arrived: meshes for all six pages (6.0 MB), previews for all six (16.2 MB), the dressing (2.4 MB), the lookup tables (0.5 MB) and the shell (0.9 MB). That is 25.9 MB, or **10 s on the desktop profile against a 2.5 s target and 51 s on the phone profile against 3.5 s**. The 150 MB and 60 MB ceilings are met. The first frame is the problem.

At these profiles the first frame can carry about **6 MB on a desktop** (2.5 s × 20 Mbps) and **1.7 MB on a phone** (3.5 s × 4 Mbps). Even the entrance page alone (mesh 1.8 MB, preview 2.8 MB, dressing and tables) is about 8 MB. [first-frame.md](first-frame.md) turns this into a plan: a simplified proxy of each page with its own small atlas, about 4.9 MB on desktop and 1.4 MB on the phone, with full pages streamed afterwards. These are measurements of a model. The device test (`device-test.md`) measures the real first frame.
