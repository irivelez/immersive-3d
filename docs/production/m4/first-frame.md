# First frame of the bay in 2.5 s and 3.5 s

The brief asks for a composed, interactive first frame in about 2.5 s on a laptop and 3.5 s on a phone, followed by streamed quality. Today the bay's first frame needs 25.2 MB, so it takes 10 s at the desktop profile and 50 s at the phone profile. This page gives Astra a plan that gets the bay to about 4.9 MB on desktop and 1.4 MB on the phone. It names the files, their resolutions, formats and order, and what streams after the first frame.

**Measured and estimated.** Each figure is marked. Measured figures come from four sources:

- the newest farm manifest, `astra-140226-17572` (21 December, 14:02);
- the real bake `ax-shafts-125809-24161`, re-encoded with the bay's own preview encoder (`tiles.encode(..., preview=True)`, copied into a scratch script) and compressed with gzip −9 and brotli −11;
- the shell of the 20 December bay build;
- three.js's Basis transcoder.

Every proxy size is an estimate (marked "est."): nobody has built a proxy yet. Nothing here was measured on the owner's devices. The bay's files (`main.ts`, `stream.ts`, `asset.ts`, `studio/bake/tiles.py`, `compare.mjs`) are on Astra's branch `web/bake-pipeline` (#8), not yet on main.

## Budget

| Profile ([fixtures](../fixtures.json)) | Throughput | Pure transfer limit | Plan for | Left for latency, decode and the first draw |
| --- | --- | --- | --- | --- |
| Desktop: 20 Mbps, 30 ms | 2.5 MB/s | 6.25 MB in 2.5 s | **≤ 5.0 MB** (2.0 s) | 0.5 s. Connection and three dependent round trips take about 0.15 s. |
| Phone: 4 Mbps, 100 ms | 0.5 MB/s | 1.75 MB in 3.5 s | **≤ 1.4 MB** (2.8 s) | 0.7 s. Connection and round trips take about 0.5 s. |

The margins are estimates. Shader compilation is the unknown. The plan overlaps it with the download (see [Order](#order-of-the-first-frame)), and the [device test](device-test.md) measures it.

## The first frame today

Here is the startup set of the newest manifest. `main.ts` loads all of it before the first draw.

| Group | Files | MB | Basis |
| --- | --- | ---: | --- |
| Shell | `bay.html`, bundle (744 kB, 197 kB gzip), CSS, decode worker (126 kB, 38 kB gzip) | 0.24 | measured, 20 December build |
| Manifest | `bay.json` | 0.03 | measured |
| Lighting | `agx-z` 0.05, `ambient-z` 0.23, `visibility-z` 0.05, `sky.exr` 0.16, `density-z` 0.02 | 0.51 | manifest |
| Surface detail | `marble.bin` 1.70, `grain.bin` 1.05 | 2.75 | manifest |
| Dressing | `dressing.bin` | 2.35 | manifest |
| Hall meshes | six pages, 1.05 M triangles, meshopt plus deflate (19.1 MB unpacked) | 6.82 | manifest |
| Page previews | six AXT2 maps at half resolution, 5.4 M texels | 12.47 | manifest |
| **Total** | | **25.17** | 10.1 s at 20 Mbps, 50 s at 4 Mbps |

The phone loads the same set as the desktop, and fetches it one page at a time: `loadPages` runs one loader on mobile and two on desktop.

### Why smaller copies of today's atlases won't do

Smaller AXT2 levels are cheap. These sizes come from the real ax-shafts pages, encoded as the bay encodes its previews:

| Page atlas | ½ | ¼ | ⅛ | 1/16 |
| --- | ---: | ---: | ---: | ---: |
| 1280 (`light-1`) | 1.45 MB | 0.43 MB | 0.12 MB | 0.03 MB |
| 1792 (`light`, `-2`, `-3`, `-5`) | 2.31–2.82 MB | 0.70–0.84 MB | 0.20–0.23 MB | 0.06 MB |
| 2048 (`light-4`) | 3.66 MB | 1.09 MB | 0.29 MB | 0.08 MB |
| Bytes per texel | 2.9–3.5 | 3.5–4.2 | 4.0–4.7 | 4.7–5.0 |

The newest bake's own half-resolution previews take 2.3 bytes per texel, two thirds to four fifths of the ax-shafts figure. The estimates below assume a third is saved at the smaller levels as well: 2.8 bytes per texel at ¼, 3.0 at ⅛ and 3.2 at 1/16. If only a fifth is saved, the proxy atlases grow by about 0.2 MB on desktop and 0.07 MB on the phone.

But the content of these levels would be wrong. Each page atlas holds 7,000 to 29,000 charts at 32 to 56 % occupancy, with a 2-texel margin. The average chart is 6 to 18 texels across: on page 0 it is 2048² × 0.385 / 18,599, about 9 × 9 texels. `tiles.write()` caps the preview divisor at the margin for exactly this reason. At ¼ and below, most charts fall under one texel and blend with their neighbours in the atlas, which are unrelated surfaces. A wider margin would cost full-resolution density on every page. So the first frame needs its own geometry with its own small atlases: **proxies**.

## Plan: a proxy for each page

For every page the bake makes two proxies, one for desktop and one for the phone. A proxy has two parts:

- **mesh:** a simplified copy of the page mesh. Its border vertices are locked, so it meets the full neighbouring pages without cracks.
- **atlas:** a new lightmap UV set, about 65 % occupied. It is filled by transferring the page's float light, colour and factor maps, so no new path tracing is needed. It is encoded as AXT2 with `preview=True`.

The first frame draws proxies only. Full pages replace them in the order that previews replace pages today.

The atlas side is `S × √(occupancy / 0.65) / k`, where `S` is the page's atlas size and `k` is the density divisor. It is rounded to a multiple of 16. Proxy mesh bytes assume 8 bytes per triangle. Today's pages take 5.9 to 7.2 bytes per triangle, and simplified meshes compress less well.

### Desktop proxies

| Page | Span | From the start camera | Mesh | Atlas | MB, est. |
| --- | --- | --- | --- | --- | ---: |
| 0 | 0–24.3 m | 0–20 m (camera inside) | 30 %: 76 k triangles, 0.61 MB | 784², ½ density, 1.41 MB | 2.02 |
| 1 | 24.3–40.5 m | 20–37 m | 30 %: 20 k, 0.16 MB | 240², ¼, 0.16 MB | 0.32 |
| 2 | 40.5–78.3 m | 37–74 m | 15 %: 23 k, 0.18 MB | 400², ¼, 0.45 MB | 0.63 |
| 3 | 78.3–83.7 m (focal page) | 74–80 m | 8 %: 13 k, 0.11 MB | 240², ⅛, 0.17 MB | 0.28 |
| 4 | 83.7–126.9 m | 80–123 m | 6 %: 16 k, 0.13 MB | 192², ⅛, 0.11 MB | 0.24 |
| 5 | 126.9–162.0 m | 123–158 m | 4 %: 6 k, 0.05 MB | 160², ⅛, 0.08 MB | 0.13 |
| | | | 154 k triangles, 1.24 MB | 2.38 MB | **3.62** |

From the start camera at 1152 × 720, page 2 fills about 45 % of the frame and pages 4 and 5 about 20 % (est., from the hall's 35 m width). That is why page 2 keeps ¼ density.

### Phone proxies

| Page | Mesh | Atlas | MB, est. |
| --- | --- | --- | ---: |
| 0 | 10 %: 25 k, 0.20 MB | 192², ⅛, 0.11 MB | 0.31 |
| 1 | 10 %: 7 k, 0.05 MB | 128², ⅛, 0.05 MB | 0.10 |
| 2 | 6 %: 9 k, 0.07 MB | 192², ⅛, 0.11 MB | 0.18 |
| 3 | 4 %: 7 k, 0.05 MB | 112², 1/16, 0.04 MB | 0.09 |
| 4 | 3 %: 8 k, 0.06 MB | 96², 1/16, 0.03 MB | 0.09 |
| 5 | 2 %: 3 k, 0.02 MB | 80², 1/16, 0.02 MB | 0.04 |
| | 59 k triangles, 0.45 MB | 0.36 MB | **0.81** |

### The first-frame sets

| | Desktop MB | Phone MB | Basis |
| --- | ---: | ---: | --- |
| Shell and manifest | 0.27 | 0.27 | measured |
| Lighting | 0.51 | 0.28 | measured for desktop. The phone figure is est.: `ambient` as 8-bit log instead of half float (0.10) and a smaller sky (0.06). |
| Proxies | 3.62 | 0.81 | est. |
| Dressing near the camera | 0.50 | 0.05 | est.: `dressing.bin` split by page. Desktop takes pages 0–1 with textures at ¼; the phone takes page 0 with textures at ⅛. |
| Marble and grain | — | — | after the first frame, behind 1 × 1 placeholders |
| **Total** | **4.90** | **1.41** | about 2.4 s and 3.5 s (est.) |

If the phone run misses, cut in this order:

1. near dressing (−0.05 MB);
2. the proxies of pages 3–5 to 1/32 (−0.07 MB);
3. as a last resort, a WebP poster of the start view as the first frame, faded into the live render. The poster is about 0.03 MB at 688 × 1489: WebP at quality 0.75 measured 0.25 bit per pixel on the matched S5 frame. It is not interactive, so it does not meet the brief by itself.

## Order of the first frame

1. **`bay.html`** preloads the bundle and the decode worker with `modulepreload`. A short inline script starts the manifest fetch before the bundle has loaded. That saves one round trip, about 0.1 s on the phone.
2. **Manifest.** Then request the whole first-frame set at once. HTTP/2 shares the line, and the frame needs every file anyway. Mark the lighting set and the proxies of pages 0 and 1 `fetchpriority: 'high'`, then pages 2 to 5, then the near dressing. Keep `loadPages`' serial loader for refinement only.
3. **Decode** each AXT2 atlas in the worker as it arrives. Parse each proxy mesh with the meshopt decoder.
4. **Compile while downloading.** Build the materials with 1 × 1 placeholders for grain and marble and keep the `SCAN_GRAIN` and `MARBLE` defines, so nothing recompiles later. Each placeholder holds the value that makes its term neutral. Call `renderer.compileAsync(scene, camera)` as soon as the proxy meshes exist.
5. **Draw** once the set has decoded. Call `markComposed()` from [tiers.ts](../../../apps/web/src/delivery/tiers.ts), so that `?meter` and `measure.mjs` record the time.

The desktop frame includes the floor reflection. The phone tier turns reflection off.

## After the first frame

**Desktop**, at about 2.5 MB/s:

| Step | Files | MB | Time |
| --- | --- | ---: | ---: |
| 1 | `grain.bin`: stone grain on the near surfaces | 1.05 | 0.4 s |
| 2 | Page 0 mesh and half-resolution preview, which replace its proxy | 4.18 | 1.7 s |
| 3 | The rest of the dressing | 1.85 est. | 0.7 s |
| 4 | Pages 1, 2, 3, 4 and 5 (mesh and preview), nearest the visitor first | 15.1 | 6.0 s |
| 5 | Full-resolution maps under the existing `refinements()` and `select()` rules, within the tier's GPU budget | up to 57.8 | as the visitor walks |
| 6 | `marble.bin`, when the visitor is within 25 m of page 3 | 1.70 | 0.7 s |

About 9 s after the first frame, the whole hall reaches today's first-frame quality. Today the visitor waits 10 s for that one frame.

Swap a proxy for its full page in a single frame once both mesh and preview have decoded. The light data is the same, so the swap only sharpens the page.

**Phone**, at about 0.5 MB/s:

1. Grain: 1.05 MB in 2.1 s, or a 256² version of 0.26 MB (est.).
2. The desktop proxies of pages 0 and 1: 2.34 MB, 4.7 s.
3. The desktop proxies of pages 2–5 as the visitor walks: 1.28 MB.
4. Page 0's full mesh and preview: 4.18 MB, 8.4 s. Its preview takes 8 MiB of the tier's 32 MiB.
5. Full-resolution maps under the phone rules of `refinements()`: files ≤ 12 MB, atlases ≤ 2048.

## KTX2 and Basis

The first frame does not need KTX2. Refinement does, because of GPU memory.

| | AXT2 today | KTX2 UASTC, est. | Basis |
| --- | --- | --- | --- |
| Transcoder (`basis_transcoder.wasm` and `.js`) | — | 0.26 MB gzip, once | measured |
| On disk, light and colour planes | 2.3–3.2 bytes/texel | about 1.0 byte/texel: 3–5 bits per texel per plane after RDO and Zstandard | typical figures, not measured here |
| Desktop proxy atlases | 2.38 MB | 0.95 MB + transcoder: **−1.2 MB** | est. |
| Phone proxy atlases | 0.36 MB | 0.12 MB + transcoder: +0.02 MB, so load the transcoder after the first frame | est. |
| All six full maps | 57.8 MB | about 21.6 MB, so the whole bake drops from 82.7 to about 46.5 MB | est. |
| GPU memory, one 2048² page | 32 MiB (two RGBA8 planes) | 8 MiB (BC7 or ASTC 4 × 4) | computed |
| Full pages resident | desktop 3, phone 1 | desktop 12, phone 4 | computed from the 96 and 32 MiB tier budgets |

**Risk.** The light plane stores log irradiance over 19 stops in 8 bits, so one code is 0.075 stop. A block-compression error of 1–2 codes may band in the dark shafts. Encode one page with `basisu` in the farm container (CPU), then compare it with `studio/bake/compare.mjs` at the S5, mid and up views before switching. If the light plane fails, keep it in AXT2 and move only the colour plane: it holds ordinary base colour.

## Other levers, measured

- **Brotli.** It shrinks the six ax-shafts meshes from 6.05 MB (gzip −9) to 4.36 MB (brotli −11), 28 % less. It only helps if the host serves `Content-Encoding: br`, and the deflate wrapper in `asset.ts` would then be dropped for meshes.
- **Lightmaps** gain nothing from gzip or brotli, because they are already deflated. Only the codec or the resolution changes their size.
- **The lighting set** is already small. `visibility` is 1.17 MB raw and 0.05 MB wrapped.

## What Astra changes

The bake runs on the farm (`studio/bake/`):

1. Add a proxy step per page and tier with the shares in the tables:
   - Decimate the page mesh, with the border vertices locked: meshoptimizer `simplify` with `LockBorder`, or Blender's Decimate with a vertex group that protects the border.
   - Unwrap the proxy at its atlas side with a 2-texel margin.
   - Fill the atlas with an EMIT bake, selected to active, from the float light, colour and factor maps that `tiles.write()` receives. The marble detail bake already uses this route.
   - Encode it with `tiles.encode(..., preview=True)`.

   This takes CPU minutes and no path tracing.
2. In the manifest, add per page `proxy: { desktop: { mesh, map }, phone: { mesh, map } }`. List the proxy files under `assets` with `bytes`, `sha256` and `compression`, like every other file.
3. Split `dressing.bin` by page, with first-frame textures at ¼ (desktop) and ⅛ (phone).
4. Only if the phone run misses 1.4 MB: write `ambient` as 8-bit log and make the sky smaller.

The browser code is in `apps/web/src/bay/`:

5. Read the M4 tier with `selectTier()` ([README](README.md#tiers)). Load `proxy.phone` on `phone` and `proxy.desktop` otherwise.
6. Fetch the first-frame set at once and keep the serial loader for refinement.
7. Add the grain and marble placeholders, run `compileAsync` during the download and call `markComposed()` at the first draw.
8. Start refinement at the first draw. Replace a proxy by its full page in one frame.

## How to check

```sh
node scripts/benchmark/measure.mjs --dir <bay build with bake/> --page bay.html \
  --profile desktop --network profile --channel chrome --out desktop.json
node scripts/benchmark/measure.mjs --dir <bay build with bake/> --page bay.html \
  --profile phone --network profile --channel chrome --out phone.json
```

- **Desktop passes** with `composed.ms` ≤ 2500 and `payload.resourceTiming.beforeComposed.transfer` ≤ 5.0 MB.
- **Phone passes** with ≤ 3500 ms and ≤ 1.4 MB. This run uses the laptop's GPU at the phone's size and speed. The phone itself is measured in the [device test](device-test.md).

A run labelled `software-rendered` does not count.

## Still open

- **Proxy sizes** are estimates. The first farm run that builds proxies replaces them, and the tables should then be updated.
- **Shader compile time on real GPUs** is unmeasured for the bay. On 21 December, a packaged 20 December bay with `?meter` did not compose within 120 s in headless Chrome on the M2, while the machine was heavily loaded. The cause was not diagnosed, and the same build composed in 2.1 s under SwiftShader. The device test answers this on the owner's laptop.
- **The dressing split** and the lighting re-encode for the phone are estimates.
