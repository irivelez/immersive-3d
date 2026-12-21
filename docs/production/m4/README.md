# M4 · Delivery

**M4 remains open.** It closes when the owner's laptop and phone have been measured and she has played the bay: the [device test](device-test.md), about an hour. The tiers, packages and measurements below already run on today's entries, and on the bay as soon as it lands.

- [Tiers](#tiers): one module every entry imports, with `?tier=` and a capability probe.
- [Offline package and the size of each tier](offline.md).
- [First frame in 2.5 s and 3.5 s](first-frame.md): what the bay changes to get there.
- [Measuring an entry](../../../scripts/benchmark/README.md#measuring-an-entry-m4): `scripts/benchmark/measure.mjs`, and `?meter` for a physical device.
- [Device test](device-test.md): the owner's checklist.

## Tiers

An entry selects its tier once, before it creates a renderer, and reads every quality setting from it ([tiers.ts](../../../apps/web/src/delivery/tiers.ts)):

```ts
import { markComposed, pixelRatio, selectTier } from '../delivery/tiers'

const { tier } = selectTier()            // ?tier=<id>, otherwise the probe
renderer.setPixelRatio(pixelRatio(tier, innerWidth, innerHeight, devicePixelRatio))
// …after the first frame that shows the composed scene:
markComposed()
```

| Tier | The probe picks it for | Resolution cap | Sun shadow map | Effects | Textures | Payload ceiling | Target |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `desktop-high` | NVIDIA, Radeon RX or Pro, Apple M Pro, Max or Ultra, or Intel Arc, with 8 or more cores, 8 GB and 16384-texel textures | 2560 × 1440, pixel ratio ≤ 2 | 4096 | reflection, air, finish, antialiasing | every refinement kept resident; atlases ≤ 8192; 256 MiB | 150 MB | 60 fps; first frame 2.5 s |
| `desktop` | any other hardware GPU without a touch-only screen | 1920 × 1080, pixel ratio ≤ 2 | 2048 | reflection, air, finish, antialiasing | refinements near the visitor; atlases ≤ 4096; 96 MiB | 150 MB | 60 fps; 2.5 s |
| `phone` | a touch-only or mobile device, or Data Saver | about 1 megapixel (1280 × 800), pixel ratio ≤ 2 | 1024 | air and finish, no floor reflection | near the visitor; atlases ≤ 2048, files ≤ 12 MB; 32 MiB | 60 MB | 30 fps; 3.5 s |
| `illustrated` | no WebGL 2, a software renderer or a major performance caveat | no 3D view | none | none | none | 2 MB | first plate 2.5 s |

**Brief and design.** The payload ceilings, first-frame times and frame rates come from the [brief](../BRIEF.md). Everything else is our starting design. The GPU budgets (96 and 32 MiB), the phone's 12 MB and 2048-texel caps and the 1920 × 1080 desktop cap copy what the bay already does. The device test checks them, and the numbers change with its data. A ceiling is in decimal megabytes and covers the whole visit: shell, first frame and every refinement.

**Why a phone keeps the air.** The floor reflection draws the whole scene a second time, at a third of the resolution. The air is the haze and the shafts that carry the reveal. It costs a per-pixel march of up to 12 steps, so the phone's pixel cap is set to pay for it. Measure before trading it away.

**The probe.** It opens one short-lived WebGL 2 context, first with `failIfMajorPerformanceCaveat`. It reads the unmasked renderer, the texture limit, float render targets, compressed texture families, the pointer type, cores, device memory, Save-Data and whether WebGPU exists. It runs no benchmark. Safari reports every Apple GPU as "Apple GPU", so Safari on a Mac gets `desktop`, never `desktop-high`. `?tier=auto`, or no value, runs the probe. A value that names no tier is reported as `ignored`, and the probe decides. The owner's M2 laptop gets `desktop`.

`selectTier()` publishes its choice as `<html data-tier>`, a `delivery:tier` performance mark and `window.__delivery`. Later calls on the same page return the same selection, so the probe runs once and the boot script in a package agrees with the entry.

## What each entry needs to adopt it

None of today's entries imports the tiers yet. The harness and the packages already work without that: they read each entry's own first-frame signal.

**The bay** (Astra, `apps/web/src/bay/`) reads `?tier=` as its own texture switch. `full` loads every light map before the first frame, `auto` streams them, and any other value means previews only. Until the bay adopts the tiers, `?tier=phone` on the bay gives a preview-only hall. The change is about a dozen lines:

| Today in the bay | With the tier |
| --- | --- |
| `params.get('tier') ?? (capture ? 'full' : 'auto')` | `capture ? 'full' : 'auto'`, because `?tier=` now names the delivery tier |
| `matchMedia('(pointer:coarse)')` decides `mobile` | `tier.id === 'phone'` |
| `refinements()`: `(mobile ? 59 : 149) * 1_000_000 - startup` | `tier.payloadCeiling - 1_000_000 - startup` |
| `refinements()`: `mobile && (cost > 12_000_000 \|\| page.atlas.size > 2048)` | `cost > tier.textures.maxFileBytes \|\| page.atlas.size > tier.textures.maxAtlas` |
| `select()`: `(mobile ? 32 : 96) * 1024 * 1024` | `tier.textures.gpuBytes`. In `all` mode, keep every page within it whatever the distance |
| `resize()`: `Math.min(devicePixelRatio, Math.sqrt(2073600 / (width * height)))` | `pixelRatio(tier, width, height, devicePixelRatio)` |
| `params.get('reflection') !== '0'`, and the same for `air` and `finish` | the same, `&& tier.effects.reflection` (and `air`, `finish`) |
| `window.__bay` set in the first `draw()` | also call `markComposed({ bytes: loadedBytes })` |
| none | for `tier.id === 'illustrated'`, show a still and a sentence instead of starting WebGL |

**The tour** (ax-tour) and **the visit** take the same steps: pixel ratio, effects and `markComposed()`.

## Measured so far, without a physical device

Every run here is the agent's own. None is an M4 result.

| Entry | Browser and renderer | First composed frame | Walk | Transferred |
| --- | --- | --- | --- | --- |
| Bay, 20 December bake, desktop profile, loopback | Chromium headless, SwiftShader: **software-rendered** | 2.1 s (`window.__bay`) | 0.6 fps, 10 s walk | 14.4 MB before the first frame, 26.1 MB after the walk |
| Greybox, desktop profile, loopback | Chrome 159 headless, Apple M2 through Metal: hardware, on a machine shared with fifteen agents | 7.3 s, fresh profile | 57.9 fps, p90 16.7 ms | 0.15 MB |
| Visit, desktop profile, loopback | Chromium headless, SwiftShader: **software-rendered** | 2.3 s (`alex:interactive`) | not meaningful | 0.49 MB |

1. **The bay's first frame is too heavy for the targets.** It waits for all six page meshes and previews: 25.9 MB in the newest manifest. That is about 10 s at the desktop profile's 20 Mbps and 51 s at the phone's 4 Mbps, against 2.5 s and 3.5 s. Both ceilings are met. [first-frame.md](first-frame.md) gives the plan: page proxies of about 4.9 MB on desktop and 1.4 MB on the phone.
2. **A cold real GPU starts slowly.** On the M2 in a fresh Chrome profile, the greybox's script arrived at 0.24 s and its first frame at 7.3 s. Under SwiftShader it took 0.3 s. Context creation and Metal shader compilation dominate on a cold cache, and a first-time visitor has a cold cache. The device test compares a first open with a reload.
3. **Software numbers are labelled.** Every run whose renderer matches SwiftShader, llvmpipe or WARP says `software-rendered: not a device measurement`. That covers every headless run on CI.
