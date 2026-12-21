# Meridian Hall browser measurements

Run from the source root with the prepared Node and Playwright. Set KIT to the verified production kit, WEB to the candidate’s portable Web folder and RUN to a writable working directory outside the distribution. The benchmark writes a new directory and never builds or modifies either site. Reserve one render slot for the entire run.

~~~bash
source "$KIT/env.sh"
flock "$RUN/render.lock" node scripts/benchmark/run.mjs "$KIT" "$WEB" "$RUN/performance-final"
~~~

The default run launches 30 independent cold browser processes and four diagnostic walks in series. It alternates the build order between rounds and profiles. The browser uses the desktop and phone network profiles in fixtures.json. Both sites use the same relative path under an ephemeral loopback server, with cache and service workers disabled. The server compresses text resources with Node gzip level 9. Each response body is checked against Resource Timing. The standalone HTML, licence notices and reports have no part in the startup cost unless the page requests them.

| Option | Effect |
| --- | --- |
| `--only=entrance,explore,skip` | Restrict the run to cold input timings. Any subset of those scenarios is valid. |
| `--only=detail` | Separate first-frame readback, uninterrupted walk and repeat-visit memory samples. |
| `--profile=desktop` or `--profile=phone` | Restrict the viewport and network profile. |
| `--build=baseline` or `--build=candidate` | Restrict the site. The baseline comes only from KIT/baseline/Web and is checked against SHA256SUMS. |
| `--runs=1` | Short pilot. Use at least three rounds for cold comparisons. |
| `--entry=pointer` | Activate Explore using a mouse press at the button centre. Default activation is the Enter key on the focused button. Both produce trusted browser events. |
| `--cycles=4` | Repeated table visits per diagnostic walk. At least two permit a comparison after the first inspection. |

## Reading a run

Start with report.md and summary.json. Check the hashes, host limits, order and profiles in method.json. Each numbered JSON file contains the raw trial, with times in milliseconds relative to that navigation. A failed trial preserves available evidence and stops the run. Use a fresh directory for a retest.

- **Entrance.** After the first application draw, focus the live canvas and hold W through the first frame that moves the eye forward. The same key and stationary start are required on both builds.
- **Explore.** Activate the new entry button, wait for its first stationary frame and completion of the activation event, then hold W. Entry time includes that wait. The archived button started walking automatically and has no equivalent.
- **Skip.** Activate the table shortcut while the module loads. The shell must queue the action and render the table as its first live frame.
- **Detail.** Read the completed stationary frame on a separate launch. For the new portrait camera, first remove the initial framing angle with a real drag. Hold W without polling or readbacks down the aisle. Track camera distance and square texture allocations around the 13 m, 9 m and 6 m crossings. When the visitor stops near the rim, check that full resolution returns. For memory sampling only, activate the restart, table, measure and leave controls programmatically. Wait for each phase to render. Sample with Controls open after each cycle.

The probe runs outside both builds. It associates each WebGL viewMatrix with the program actually drawing into the default framebuffer. Camera position is the inverse rigid transform of the origin. A forward change must exceed 10 micrometres. A centre-row readback checks colour variation and forces GPU work to finish before the drawing buffer is discarded. This adds diagnostic cost. The application readiness and draw marks alone describe submission.

Keyboard and mouse timings measure Chromium events under emulation. WebGL submission gaps include scheduling and graphics back-pressure. Process memory uses Linux proportional set size when available. The renderer heap includes the trace collector. These checks cannot establish compositor timing, display latency, phone touch response, native GPU memory, sustainable frame rate, thermal behaviour or long-term memory stability.

## Measuring an entry (M4)

`measure.mjs` loads one built entry in a cold browser and writes one JSON file: the time to the first composed frame, frame times over a scripted walk, the bytes transferred and the GPU renderer string. It serves the folder like `site.mjs` (loopback, the same nested path, gzip level 9 for text, `no-store`), disables the HTTP cache and blocks service workers. It never overwrites a result, so give each run a new `--out`.

~~~bash
# The bay, once built with BAY_ASSETS set (vite.bay.config.mjs writes studio/out/web-bay)
node scripts/benchmark/measure.mjs --dir studio/out/web-bay --page bay.html --out .scratch/m4/bay-desktop.json
node scripts/benchmark/measure.mjs --dir studio/out/web-bay --page bay.html --profile phone --out .scratch/m4/bay-phone.json
# The greybox and the visit
npm run build:monumental --workspace @immersive-3d/web
node scripts/benchmark/measure.mjs --dir apps/web/dist-monumental --page monumental.html --out .scratch/m4/greybox.json
npm run build --workspace @immersive-3d/web
node scripts/benchmark/measure.mjs --dir apps/web/dist --page index.html --out .scratch/m4/visit.json
# A real GPU on a Mac: the installed Google Chrome, in a visible window
node scripts/benchmark/measure.mjs --dir studio/out/web-bay --page bay.html --channel chrome --headed --out .scratch/m4/bay-mac.json
~~~

| Option | Effect |
| --- | --- |
| `--dir` and `--page`, or `--url` | A built folder to serve, or a page that is already served. |
| `--tier desktop-high\|desktop\|phone\|illustrated` | Adds `?tier=`. Other values pass through with a note; the bay reads `full` and `auto` itself until it imports `apps/web/src/delivery/tiers.ts`. |
| `--query k=v` | Any further query parameter. Repeatable. |
| `--profile desktop\|phone` | Viewport and pixel ratio from `docs/production/fixtures.json`. `phone` also emulates touch. |
| `--network none\|profile` | `none` (default) is unthrottled loopback, a lower bound. `profile` applies the fixture's bandwidth and latency. |
| `--walk 30` | Seconds of scripted walk, paced by the clock: forward, turn, a drag look, strafe and back. |
| `--settle 1000` | Milliseconds between the first composed frame and the walk. |
| `--ready mark\|bay\|alex\|greybox\|draw`, `--start <selector>` | Override the entry's readiness signal, or click a control before walking. |
| `--channel chrome`, `--headed` | Use the installed Chrome and a visible window, for real GPU timings. |
| `--timeout 180` | Seconds to wait for the first composed frame. |

The page-side measurement is `apps/web/src/delivery/meter.ts`, injected before any page script. The first composed frame is the `delivery:composed` mark (`markComposed()` in `tiers.ts`) when the entry sets it. Otherwise it is the entry's own signal: `window.__bay` set by the bay's first draw, the visit's `alex:interactive` or `alex:illustrated` mark, or the greybox's first draw after `data-ready`. For an unknown page it is the first frame that draws triangles into the default framebuffer. `composed.source` says which one was used.

- `label`: `software-rendered: not a device measurement` whenever the renderer matches `SOFTWARE_RENDERER` in `tiers.ts` (SwiftShader, llvmpipe, WARP). Headless runs normally are. Otherwise `hardware-rendered: <renderer>`.
- `gpu`: vendor and renderer from the page's own WebGL context (`source: page`), or from a throwaway context if the page never drew (`source: probe`).
- `composed`: `{ ms, source }`, from navigation start. `signals` holds every signal seen.
- `frames`: `windowMs`, `fps`, and `intervals` (every animation frame) and `drawn` (frames that drew to the screen) with `p50`, `p90`, `p99`, `max`, `mean` and the counts over 33.3 ms and 50 ms. `samplesMs` keeps every interval. `longTasks` counts main-thread tasks over 50 ms during the walk.
- `payload.cdp`: bytes on the wire per request from the DevTools protocol, headers included. A dedicated worker's own script reaches the page session without its bytes; those requests count as `unfinished`. `payload.resourceTiming`: Resource Timing per request (`transfer` includes a nominal 300 bytes of headers), totals for the run (`total`), per distinct file (`unique`) and before the first composed frame. The HTTP cache is disabled and the server sends `no-store`, so a file fetched twice counts twice in `total`; the bay fetches its decoder worker once per decode. Fetches made inside a worker appear in neither list; the bay fetches on the main thread.
- `tier`: the requested `?tier=`, and `page`, the `data-tier` an entry sets through `selectTier()`. `app` copies `window.__delivery` and `window.__bay`.
- `errors`: page errors, HTTP errors and blocked requests. The script exits 1 when there are any, or when no composed frame arrives.

These are Chromium measurements. Rendering in a headless or emulated phone viewport says nothing about a physical phone's GPU, thermal limits or display; use the on-device card for that (`installMeter` with `overlay: true`).
