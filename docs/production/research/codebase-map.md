# immersive-3d: architecture map for staging the monumental build

> **Since this was written.** The second page was built as section 8 recommends (`apps/web/monumental.html`, [#16](https://github.com/irivelez/immersive-3d/pull/16)). `navigation.ts` now exports `createNavigation(world)`, and `offline.mjs` also packages the new pages ([#40](https://github.com/irivelez/immersive-3d/pull/40)), so line numbers in those two files have moved. The rest of the earlier app is unchanged.

Repository at `4bbf33a` on `main`, before any page of the new build existed.
Written 2026-12-20 from a read-only pass. Nothing in the repository was modified.

**How to read the references.** A bare filename such as `navigation.ts:106` means `apps/web/src/navigation.ts`, line 106. Tests are written `tests/x.spec.ts:n`. Everything else carries its path from the repo root. `node_modules/...` references are to the installed, pinned packages (three 0.187.0, Vite 8.4.4).

**What was and was not run.** Per the rules, no Playwright run, no build, no dev server. Run today: `git log/status`, `grep`, `wc`, `ls`, and `shasum -a 256 -c` on the two committed hash lists (both pass, section 6). Anything that would need a build to confirm is marked **(inference)**. Numbers I computed rather than read are marked **(derived)**.

---

## 0. The ten facts that decide the staging

1. **Only 4 of the 70 tests load the real app** (`tests/visit.spec.ts`). They build `apps/web/index.html` in memory with `configFile:false` (`tests/visit.spec.ts:15-18`), so a second HTML entry is invisible to them, and any edit to `index.html` or `main.ts` is tested.
2. **37 tests import source modules straight into Node and assert exact numbers** (for example `toBe(p.x)` at `tests/navigation.spec.ts:38-39`, `toBeCloseTo(45.8,7)` at `:41`). They are a precise safety net for refactoring `navigation.ts`, `simulation.ts`, `guide.ts`, `gait.ts`, `cadence.ts`.
3. **`navigation.ts` is a generic algorithm bound to one room at import time**: `const plan = footprints.map(obstacle)` (`navigation.ts:12`), bounds `x∈[-5,5.34], z∈[barrierZ,3.92]` (`:106`), default safe point `(0, hall.approachZ)` (`:179`), hand-placed waypoints (`:304-305`), reader-specific separation (`:16-18`, `:254`, `:260`).
4. **`controls.ts` has no room data** and is reusable unchanged. It needs a `#stick` element (`controls.ts:12`) and knows three button ids (`controls.ts:100`).
5. **`stage.ts` is entirely room-specific** (builds room, harbour, scholars, reader, instrument: `stage.ts:78-130`). What transfers is the pattern: renderer parameters, pixel cap, adaptive resolution, walking camera.
6. **`greybox.ts` already is a footprint-driven blockout builder** (`greybox.ts:25-57`). It is covered by a test (`tests/navigation.spec.ts:17-48`) and is not in the app bundle (only import: `tests/navigation.spec.ts:5`).
7. **The default build must stay single-entry, single-chunk.** `apps/web/offline.mjs:14-16` loads `vite.config.mjs` and throws unless the output has exactly one entry chunk. `scripts/challenge/run.mjs:51-52` rejects any extra `.js/.css/.woff`.
8. **CI is only typecheck + Playwright**, with a 10-minute job timeout (`.github/workflows/check.yml:18,27`; `scripts/check:29`; `scripts/test:4-5`; `package.json:9-11`). No build to disk, no offline packaging, no hash check, no byte budget.
9. **No byte budget exists in any test.** The 650,000-byte gate lives only in the manual benchmark (`scripts/benchmark/report.mjs:249-252`).
10. **The engine is flat 2D with one eye height and room-tuned view constants**: camera y is always `hall.eye` (`stage.ts:183`), far plane 260 m (`stage.ts:72`), fog `FogExp2(…, .0155)` (`room.ts:46`), speed 1.25 m/s (`world.ts:3`). At 150 m the current fog hides about 99.5% of the far end and the walk takes 120 s **(derived)**.

---

## 1. Boot sequence

### 1.1 What `apps/web/index.html` does before any module runs

Static shell (works with JS off or delayed):

- `<main id="visit" data-phase="arrival" data-mode="free" data-boot="pending">` (`apps/web/index.html:28`), the WebGL canvas `#view` with `tabindex="-1"` (`:29`).
- Opening still: `<picture id="loading">` with four aspect-matched WebP files served from `apps/web/public/` (`:30-35`; `elementtiming="entrance" fetchpriority="high"` at `:34`).
- Illustrated fallback DOM, hidden: `#flat`, `#flatSky`, `<canvas id="flatDial">` (`:36-39`).
- Header and controls (`:41-54`), entry actions `#go`, `#tour`, `#direct` inside `section#approach` (`:55-72`), touch stick `#stick` hidden (`:73`), panels `#measure` (`:89`) and `#comparison` (`:103`), `dialog#guide` (`:131`), `aside#notice` hidden (`:162`), static reading view `dialog#study` (`:167-185`).
- Head CSS for the loading plate, `[data-boot]` states and the notice (`:9-24`); a `<noscript>` rule that hides `#visit` and shows `#study` (`:25`).

Inline classic script, an IIFE (`:186-281`). It is the first literal `<script>` in the file, which matters for a test (section 5):

| Lines | Behaviour |
| --- | --- |
| `:193-197` | Reduced motion: `#go` becomes "Visit the table", `#direct` and `#tour` are hidden. |
| `:198-206` | `say()` and `help(failed)`: show `#notice`, set `data-boot="failed"`, reveal `#rescue`. |
| `:211-231` | `framePlate()` reprojects the opening still with a CSS `matrix3d` for aspect ratios in (0.5, 1.2]. It hard-codes the arrival camera (`.075*tall`, `-PI/45`, `54+26*tall` at `:219-220`). Re-run on resize. |
| `:232-234` | A broken opening image is hidden. |
| `:235` | After 2500 ms without readiness, show "The hall is still loading." with Read and Retry. |
| `:236-238` | Capture-phase window `error` (script load failure or `ErrorEvent`) calls `help(true)`. |
| `:239-245` | **Early input queue.** `queue(id)` writes `visit.dataset.intent` (reduced motion forces `'direct'`), marks `alex:queued` with the action as `detail`, shows a message. |
| `:246-249` | Capture-phase click listeners on `#go`, `#tour`, `#direct` call `stopImmediatePropagation()` then `queue(id)`. |
| `:250-263` | Capture-phase keydown: Escape deletes the intent; Enter, Space or E on `document.body` queues `'go'`. |
| `:264-271` | `#read` opens `study.showModal()`; `#retry` reloads. |
| `:272-278` | On `alex:ready` (once): clear the timer, abort every shell listener, delete `data-boot` and `data-intent`, hide the notice. |
| `:279` | `performance.mark('alex:shell')`. |

Then `<script type="module" src="/src/main.ts">` (`:282`).

### 1.2 What `main.ts` wires up (module scope, in order)

- Imports including `./style.css` (`main.ts:1-14`); `performance.mark('alex:module')` (`:16`).
- DOM lookups by id (`:17-30`), `catalogue()` (`:30`), reduced-motion media query (`:31`).
- `sim=createVisit(aspect(),preference.matches)` (`:33`) where `aspect=()=>portrait(canvas.clientWidth||1,canvas.clientHeight||1)` (`:32`).
- `sound=createSound(...)` (`:35-38`). No `AudioContext` exists until a gesture (`sound.ts:485`).
- Mutable loop state (`:39-49`); predicates `live()`, `near()`, `stationary()`, `canWalk()` (`:50-53`).
- `roll=createRoll(visit,leaveInspection,sound.rub)` (`:56`).
- Long-task observer and a `MessageChannel` idle yield (`:57-85`); `redraw()` (`:86-91`).
- Room-specific HUD and encounter logic (`:92-345`), for example `bearings()` with z thresholds -3.6 and -3 (`:109-125`), and `visit.dataset.phase/mode` written at `:144-145`.
- `inputs=createControls(canvas,{canWalk,engage,tap,escape,action,stop,level,look,canScrub,placeOnTap,scrub})` (`:347-373`).
- Buttons and menu (`:374-441`), reduced motion (`:442-453`), reflected-daylight toggle and G key (`:454-458`), sound toggle (`:459-464`), fullscreen (`:465-473`).
- `fallback()` (`:476-490`), context lost and restored (`:491-513`), resize (`:514-518`), window blur (`:521-529`), visibility (`:530-536`).
- `ready()` (`:538-546`), `tick()` (`:548-647`).
- `maps=Promise.all([prepareDaylight(),prepareSurfaces()])` starts decoding baked data at import (`:650`).
- `start()` (`:651-675`), scheduled by `requestAnimationFrame(()=>requestAnimationFrame(start))`, or a single frame when `import.meta.env.MODE==='inline'` (`:678-679`). That is the only `import.meta.env` use in the repo (grep).

### 1.3 The single frame loop, `tick(now)` (`main.ts:548-647`)

1. Poll `gl.isContextLost()` and fall back at once (`:552-555`).
2. `suspended` = hidden tab, an open menu or reading dialog, lost graphics outside an inspection, or a paused tour (`:556-557`).
3. `dt` = clamp of real elapsed time to `limit=min(opening?1/60:.4, .4-unseen)`; zero when suspended (`:562-567`).
4. `sound.pause(suspended)` (`:568`).
5. If the document is visible: `input = canWalk() ? inputs.sample(dt,now) : idle` (`:570-571`).
6. `sim.advance(dt,input,aspect(),accepting?inputs.idleLead:0)` returns `{travel,contacts}` (`:573`); a tapped key brakes (`:574`).
7. Phase-change HUD (`:575-580`), `roll.advance(dt)` (`:581`), `bearings()` (`:582`), tour progress bar (`:583`).
8. Decide `control` and `animate` (`:584-597`). Idle animation is sampled at 1/30 s, or 1/10 s at the shelf (`:587`).
9. If live and something changed: `ear=stage.render(v,elapsed,cut)` (`:598-603`); marks `alex:draw` on the first draw (`:608`) and `alex:motion` on first travel (`:609-612`); `stage.reach()` at most every 0.10 s (`:613-621`).
10. Else, if not live: `illustrate(...)` on the 2D canvas when dirty at the table, measure or compare phases (`:625-631`).
11. Build a `SoundFrame`, `sound.update(frame)` (`:632-633`), captions (`:634-635`), then `ready()` (`:636`).
12. Either yield after an idle draw that blocked the UI thread (`:638-645`) or `requestAnimationFrame(tick)` (`:646`).

`ready()` runs once: makes the canvas focusable, hides `#loading`, dispatches `alex:ready` on `#visit`, marks `alex:interactive` or `alex:illustrated`, then `alex:next` one frame later (`:538-546`).

There is exactly one loop. The simulation subdivides each frame into steps of at most 1/60 s (`simulation.ts:118-123`).

### 1.4 Capability probe and how the illustrated fallback is chosen

`start()` (`main.ts:651-675`):

```ts
gl=canvas.getContext('webgl2',{antialias:devicePixelRatio<1.5,powerPreference:'high-performance'})   // :653
if(gl){ await maps; stage=createStage(canvas,undefined,undefined,visit.dataset.intent==='direct'?undefined:v,inputs) } // :654-657
if(!stage)fallback()                                                                                  // :658
```

Three routes lead to the illustrated mode:

| Trigger | Code |
| --- | --- |
| `getContext('webgl2')` returns `null` | `stage` stays undefined, `fallback()` (`main.ts:658`) |
| Anything in `start()` throws (for example `createStage`) | `catch`: `stage=undefined; fallback(); if(intent&&arrival)table(); ready(); requestAnimationFrame(tick)` (`:667-674`) |
| Context lost at run time | `webglcontextlost` listener (`:491-496`) or the per-frame poll (`:552-555`) set `lost=true` and call `fallback()`; `webglcontextrestored` undoes it (`:497-513`) |

`fallback()` (`:476-490`) clears input, pauses the simulation, adds class `flat` to `#visit`, unhides `#flat`, copies the loaded still into `#flatSky`, disables the motion and daylight toggles, and sets `v.reduced=true` when no stage exists. Walking is impossible there because `canWalk()` requires `live()` (`:50`, `:53`). The fallback draws the bronze dial with `illustrate()` (`illustration.ts:9`), which imports drawing functions from `instrument.ts` (`illustration.ts:2`), so the fallback path still bundles three.

A separate, test-only probe exists: `tests/probe.ts:4-10` constructs `new WebGLRenderer()` and checks `getContext() instanceof WebGL2RenderingContext`.

**Antialias detail (inference).** `main.ts:653` creates the context with `antialias:devicePixelRatio<1.5`; `stage.ts:73` then asks for `antialias:true` on the same canvas. three calls `canvas.getContext('webgl2', attrs)` itself (`node_modules/three/src/renderers/WebGLRenderer.js:374-413`), and a canvas returns its existing context, so the first call's attributes should win.

### 1.5 How early input is consumed

The shell records one intent in `data-intent` (1.1). `start()` reads it three times: to skip the doorway shader warm-up for a direct visit (`main.ts:656`), to act once the stage exists (`'direct'→table()`, `'tour'→join()`, `'go'→action()` at `:662-665`), and on the error path (`:671`). `alex:ready` then deletes it (`apps/web/index.html:276`). The contract calls for this: "Keep early actions queued exactly once in index.html" (`docs/production/CONTRACT.md:12`).

---

## 2. World and geometry model

### 2.1 Who defines what

| File | Role | Evidence |
| --- | --- | --- |
| `world.ts` | Units and axes (metres, +Y up, walk toward -Z, harbour at -X: `world.ts:1`). The `hall` constant block (`:2-7`), `Phase` (`:8`), four camera `anchors` (`:10-15`), and all shared types: `Point`, `Pose`, `Ear`, `Mode`, `Owner`, `Contact`, `SoundFrame`, `Motion`, `Actions` (`:17-42`). | |
| `layout.ts` | The collision plan as data. `Footprint = Point & {kind,width,depth,angle,rim}` (`:20-26`). A module-level array `footprints` (`:27`) is filled at import by `block(...)` calls (`:28-59`). Also `stations`, `observer`, `ladderZ`, `columns`, `baseSize`, `barrierZ`, `barrierDepth` (`:5-16`) and `exchangeTime()` (`:63-65`). 46 footprints **(derived by counting `:32-59`)**. | |
| `navigation.ts` | Swept-circle solver over those footprints (section 4). | |
| `greybox.ts` | Builds a three scene from the same `footprints`: one named group per footprint (`:25-57`), 11×32 m floor (`:16-19`), column shafts of `hall.ceiling` height (`:47-51`), a copper outline at `rim+bodyRadius` (`:52-56`), visitor and reader markers with `update(p,reader)` (`:59-77`). Not imported by the app. `docs/production/CONTRACT.md:17` calls it "an early study, missing substantial furniture". | |
| `room.ts`, `room-floor.ts`, `room-materials.ts`, `room-stacks.ts`, `oculus.ts` | The visible architecture, authored separately with hard-coded placements through an `InstancedMesh` batch builder (`room.ts:68-83`, `:54-375`). **They are not generated from `footprints`.** | |

There is no walkable-area polygon. The walkable set is the rectangle `inside()` (`navigation.ts:106`) minus every footprint expanded by `rim + bodyRadius` (`navigation.ts:8-11`). Walls are footprints too: `'garden'`, `'sea'`, `'wall'`, `'back'`, `'vestibule'` (`layout.ts:32-37`).

Agreement between meshes and footprints is enforced by one browser test: `scripts/review/solids.ts:37-47` projects every opaque vertex below y = 1.9 m onto the unexpanded footprints, and `tests/navigation.spec.ts:175-178` requires the overshoot to stay under 0.00001 m.

### 2.2 Is navigation data-driven?

Half. The geometry code handles any rotated rectangle with a rounded rim, or a circle (`navigation.ts:8-11`, `:59-103`). But the module is bound to this room:

| Binding | Where |
| --- | --- |
| Obstacles built once from the imported array | `navigation.ts:1`, `:12` |
| Rectangular bounds | `navigation.ts:106` |
| Far line from `barrierZ`, `barrierDepth` | `navigation.ts:105` |
| Default safe point `{x:0,z:hall.approachZ}` | `navigation.ts:179` |
| Extra route nodes: columns with `x<0 && z<-4` shifted +2 m, and x = -3.35 and 2.60 on the far line | `navigation.ts:304-305` |
| One moving companion (the reader) with a radius that depends on `hall.shelfX` | `navigation.ts:16-23`, `:62-66`, `:251-267` |
| Module-level caches and scratch: `hit` (`:107`), `boundary` (`:176`), `nodes`, `exits` (`:299-300`) | |

It is 2D in XZ. There is no floor height, stair or level concept anywhere in `navigation.ts`.

### 2.3 Every hard-coded dimension or coordinate that assumes this room

| Quantity | Value | Where |
| --- | --- | --- |
| Start pose | x 0, z +3, yaw `.075*tall`, pitch `-PI/45` | `simulation.ts:8`; `world.ts:3`; duplicated in the shell at `apps/web/index.html:219-220` |
| Eye height | 1.60 m, constant | `world.ts:3`; used at `stage.ts:179`, `:183`; `main.ts:49`, `:626`; `guide.ts:17`, `:254` |
| Walk speed | 1.25 m/s | `world.ts:3`; `simulation.ts:105`; `gait.ts:10-11`, `:17`; `guide.ts:92`, `:139`, `:153`, `:288` |
| Acceleration, braking | 8 and 13 | `simulation.ts:109-110` |
| Key turn and tilt rates | 1.58 and 1.2 rad/s | `simulation.ts:104` |
| Pitch clamp | -1.48 to 1.46 rad | `simulation.ts:38` |
| Pointer look gain | 2.4 / 1.8 mouse, 2.1 / 1.55 touch, per view size | `controls.ts:206` |
| Step and stall limits | substeps of ≤1/60 s; frame clamp 0.4 s (1/60 on the opening frame) | `simulation.ts:118`; `main.ts:564-565` |
| Visitor radius | 0.28 m | `navigation.ts:4` |
| Reader separation | 0.70 to 0.86 m | `navigation.ts:16-18` |
| Bounds | x in [-5, 5.34], z in [-27.91, 3.92] | `navigation.ts:106`; `layout.ts:15` |
| Hall | length 21, width 10, lintel 3.4, ceiling 8 | `world.ts:3` |
| Bronze table | centre (0, -19.15), top 0.92, radius 0.83 | `world.ts:4` |
| Table standing pose | (0, -18), pitch `-atan2(.58,1.15)` | `simulation.ts:9` |
| Reader route | from (0.84, -1.05) to the shelf at x 4.55, z -14; turn radius 2.5; step 0.54 | `world.ts:5`; `gait.ts:5-7` |
| Columns | x -4.42, z = -2.6 - 4i for i = 0…6, plus (3.65, -26.6); base 1.17 m | `layout.ts:12-14` |
| Floor mesh | 11 × 32 m plane centred at z -12 | `room-floor.ts:66`; `greybox.ts:16-18` |
| Camera | fov 54° widening to 80° in portrait; near 0.015 or 0.047; far 260 | `stage.ts:72`, `:185`, `:189` |
| Portrait factor | `clamp((1.2 - w/h)/.7, 0, 1)` | `simulation.ts:11` |
| Pixel cap | 2,100,000 px and DPR ≤ 2 | `stage.ts:72`, `:155` |
| Reach radii | 2.27 m (table), 2.16 m (tags) | `stage.ts:304-305` |
| Shelf cut camera | (2.52, 1.60, -11.84) looking at (4.54, 1.47, -14.05) | `stage.ts:179-180` |
| Fog | `FogExp2(0xffe0b7, .0155)` | `room.ts:46` |
| Sun direction | (-1, .75, -.6) | `daylight.ts:222`, `:232`, `:279`; `scripts/light/sun.mjs:2` |
| Irradiance volume | 20×12×64 texels over a 10 × 8 × 32 m box offset (5, 0, 28) | `daylight.ts:323`; `irradiance.ts:22` |
| Sun-depth atlas | 1280 × 544 | `daylight.ts:12`, `:78` |
| Sky, sea | sky sphere radius 214; water plane 344 × 344; `seaY = -2.35` | `harbour.ts:6`, `:30`, `:79` |
| Hint thresholds | z < -3.6 and z > -3 | `main.ts:112`, `:118` |
| Footfalls | first stride 0.31 m, then about 0.734 m; tag contacts at x 4.54, z -13.96675 / -14.13475 | `cadence.ts:12`, `:33`, `:55` |
| Sound geometry | reflections at 2.1 m or `hall.shelfX`, heights `hall.lintel`/`hall.ceiling`; quay (-14, -6), inlet (-11, -22) | `sound.ts:283-284`, `:320` |
| Guide choreography | viewpoint (2.48, -11.09) and derived aims | `guide.ts:6-17` |

---

## 3. Rendering

**Renderer creation** (`stage.ts:72-76`):

```ts
export function createStage(canvas, camera=new T.PerspectiveCamera(54,1,.015,260), maxPixels=2_100_000, entry?:View, input?:{readonly looking:boolean})
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.toneMapping=T.AgXToneMapping
renderer.toneMappingExposure=1.24
```

| Aspect | Finding |
| --- | --- |
| Backend | `WebGLRenderer` on WebGL 2. No WebGPU use anywhere in `apps/web/src` (grep). The installed three does ship `three/webgpu` (`node_modules/three/package.json:18`). |
| Antialias | MSAA requested; effectively on only when `devicePixelRatio < 1.5` (section 1.4, inference). |
| Pixel ratio | No `setPixelRatio` (grep). `resize()` computes `ratio=min(devicePixelRatio||1, 2, sqrt(maxPixels/(w*h)))` and calls `renderer.setSize(w*ratio*scale, h*ratio*scale, false)` (`stage.ts:147-158`). |
| Adaptive resolution | While walking: after 5 slow frames (`dt > 1/26`) drop to 0.82; with a frame over 0.09 s drop to a floor of 0.64–0.72; 0.72 if the first render took over 240 ms; restore to 1 after 0.38 s of stillness (0.8 s while a finger is down) or 12 fast frames (`stage.ts:160-164`, `:197-219`, `:252-255`). Documented at `docs/living-library.md:39`. |
| Tone mapping | AgX, exposure 1.24 (`stage.ts:74-75`; `docs/living-library.md:7`). |
| Output colour space | Never assigned in `apps/web/src` (grep), so three's default `SRGBColorSpace` applies (`node_modules/three/src/renderers/WebGLRenderer.js:313`). Colour textures set `colorSpace = SRGBColorSpace` (for example `baked-surfaces.ts:37`, `room-floor.ts:57`). |
| Shadow maps | None. `renderer.shadowMap` is never touched (grep) and is off by default (`node_modules/three/src/renderers/webgl/WebGLShadowMap.js:84`). `castShadow` flags (`harbour.ts:1408`, `scholars.ts:358`) are read by the offline sun baker as a selector (`scripts/light/sun.mjs:66`). |
| Post-processing | None. No `EffectComposer`, `RenderPass` or `WebGLRenderTarget` in `apps/web/src` (grep). |
| Culling | Static scenery gets a per-mesh `Box3` tested against the frustum each frame (`stage.ts:85-92`, `:240-245`); shelf rolls are windowed in groups (`stage.ts:14-57`, `:249-251`). |
| Shader warm-up | `renderer.compile` on the doorway view while the rest of the scene is built (`stage.ts:95-117`, `:122-127`, `:248`). |

**Lighting model.** Static light is baked; the only dynamic shadow is analytic.

- `room.ts:45-52`: `FogExp2`, a `HemisphereLight(0xffefd3,0xbb8178,1.3)` and one `DirectionalLight(0xffe1b5,6)`.
- `daylight.ts`: `prepareDaylight()` inflates a base64 deflate blob (`sun-data.ts`) with `DecompressionStream('deflate')` into a 1280×544 sun-depth atlas, and warns "Static sunlight unavailable" on failure (`:11-57`). `roomLight(scene)` (`:251-400`) patches every `MeshStandardMaterial` and `MeshLambertMaterial` (`:291-384`) and env-mapped `MeshBasicMaterial` (`:264-289`) through `onBeforeCompile`: a GLSL `illuminated()` lookup into the atlas (`:66-90`), an analytic moving shadow for the reader from sampled caster points (`:94-187`), floor inlay shading (`:190-224`), a custom air term that replaces `<fog_fragment>` (`:229-241`, applied at `:380`), and a 3D irradiance lookup (`:323`). It returns `{prepare, finish(reader)}`; `finish` yields `(on:boolean)=>void` that toggles reflected light (`:395-399`).
- `irradiance.ts:5-29`: a generated 20×12×64 `Data3DTexture`, linear filtered, clamped. Produced by `scripts/light/bounce/bake.cpp` and `pack.py` (`irradiance.ts:1`).
- `baked-surfaces.ts:10-40`: two WebP data URIs (`lime` 512², `paving` 576²) decoded with a 500 ms timeout; `bakedSurface()` returns `null` when undecoded and the caller keeps a procedural map.
- `occlusion-data.ts`: precomputed occupant visibility used by `scholars.ts`, baked by `scripts/light/occupants.mjs:1-3`.
- `oculus.ts:6-90`: a `MeshBasicMaterial` with a painted canvas map for the ceiling opening.

**Materials.** Stock three materials patched with `onBeforeCompile`; custom `ShaderMaterial` only for the sky and the water (`harbour.ts:31`, `:80`). Class-name occurrences across `apps/web/src`: `MeshBasicMaterial` 25, `MeshStandardMaterial` 21, `MeshLambertMaterial` 13, `ShaderMaterial` 2, `LineBasicMaterial` 2, `PointsMaterial` 1 (grep count, includes type checks). `onBeforeCompile` appears in 9 files (`actor-surface.ts`, `daylight.ts`, `harbour.ts`, `instrument.ts`, `reader-head.ts`, `reader.ts`, `room-materials.ts`, `room-stacks.ts`, `room.ts`).

**Camera** (`stage.ts:166-192`). Rotation order `'YXZ'` (`:76`). Walking: position `(p.x, hall.eye, p.z)`, rotation `(p.pitch, -p.yaw, 0)`, `fov = 54 + 26*tall` (`:183-185`). Inspections are cuts to fixed anchors with fov 39 or 57 plus a portrait term (`:173-177`); the shelf view uses fov `47 + 14*tall` (`:179-181`). `near` is 0.015 in close inspection and 0.047 otherwise (`:189`). `setViewOffset` shifts the picture beside or above panels (`:190`).

**Portrait and landscape.** One scalar, `tall = portrait(w,h)` (`simulation.ts:11`), is 0 at aspect ≥ 1.2 and 1 at aspect ≤ 0.5. It widens the fov, turns the starting yaw by up to 0.075 rad (`simulation.ts:8`), and selects layouts through `compact = w<520 && h<=500` and `narrow = w<760 && (h>500||compact)` (`stage.ts:170-172`). A resize calls `stage.resize()` and `sim.faceDoor(aspect())` (`main.ts:514-518`) and clears held input (`controls.ts:233-234`). The shell picks one of four stills by aspect (`apps/web/index.html:31-34`).

---

## 4. Reusable engine modules

Reuse difficulty for a 150 m world: **none** = import as is; **low** = small additive change; **medium** = extract a core, keep the room wrapper; **high** = rewrite, keep ideas.

### `controls.ts` (251 lines) — reuse: none

- **In:** `createControls(canvas:HTMLElement, actions:Actions)` (`:11`). `Actions` is the 11-callback interface at `world.ts:30-42`.
- **Out:** `{sample(dt?,frameTime?):Motion, clear(), inUse, looking, idleLead, tappedWalk, dispose()}` (`:239-250`). `sample` returns normalised `forward/right/turn/tilt` and gives a key tapped between frames a bounded 1/30 s pulse (`:36-59`).
- **DOM contract:** looks up `document.getElementById('stick')` and its `<span>` (`:12-13`); imports `./touch.css`, which styles `#view` and `#stick` (`:1`); returns focus to the canvas when a movement key is pressed on buttons with id `discover`, `openRoll` or `go` (`:100-103`), a behaviour pinned by a test (`tests/controls.spec.ts:140`).
- **Room data:** none. Only type imports from `world.ts` (`:2`), which vanish at compile time.
- **For the new world:** give the shell a `#view` canvas and `#stick><span>`, and reuse the three ids for its primary buttons or accept that keys do not return to the walk from other buttons.

### `navigation.ts` (355 lines) — reuse: medium

- **In:** module-level `footprints`, `columns`, `barrierZ`, `barrierDepth`, `hall` (`:1-2`).
- **Out:** `bodyRadius` (`:4`), `separation(reader)` (`:16`), `readerClear(p,reader)` (`:19`), `clear(a,b,reader?,walking?)` (`:108`), `safe(p,reader?)` (`:177`), `move(p,dx,dz,reader?,eye?,still?) → {x,z,travel}` with up to 6 slide passes (`:211-241`), `apart(...)` (`:251`), `stepFrom(first,before,p,dx,dz,reader)` (`:272`), `route(a,b,reader?) → Point[]` (`:313`).
- **Room data:** everything in section 2.2.
- **Scaling behaviour (derived from the code):**
  - `sweep` visits every obstacle with an AABB reject (`:72-73`). Per frame that is at most 6 passes × ⌈dt·60⌉ substeps. Several hundred footprints are still cheap.
  - `outline()` intersects every edge with every earlier edge and runs `clear()` for each candidate (`:148-175`). It is built lazily by the first blocked `safe()` (`:202`). Quadratic in footprints.
  - `waypoints()` adds 8 or 24 nodes per obstacle (`:303`) and `search()` tests links between all pairs, each link a full sweep (`:327-355`). Also quadratic, times the obstacle count.
  - Conclusion: walking scales; `safe()` and `route()` do not scale past roughly a hundred footprints without a spatial index or an authored coarse graph.
- **Missing for the brief:** floor heights and levels (stairs, platforms, galleries are named at `docs/production/BRIEF.md:36`, `:49`, `:57`), more than one moving companion.

### `simulation.ts` (155 lines) — reuse: medium

- **In:** `createVisit(tall:number, reduced=false)` (`:15`).
- **Out:** `{v, explore, join, look, pause, direct, home, faceDoor, inspect, restore, advance, brake, endTour}` (`:154`); `advance(dt,input,aspect,idleLead=0) → {travel,contacts}` (`:115-153`). Also exports `idle` (`:10`) and `portrait` (`:11`).
- **Generic parts:** look clamp (`:36-39`), velocity integration with acceleration and braking (`:103-114`), fixed substeps (`:118-123`), delayed first command via `idleLead` (`:134-136`).
- **Room parts:** door and table poses (`:8-9`), phases (`:18`, `:64`, `:69`, `:147`), reader pacing and yielding (`:86-102`), `createGuide` (`:43`), reader contacts through the cadence (`:150`).
- **Import chain:** `simulation.ts → guide.ts → navigation.ts → layout.ts → world.ts` (`simulation.ts:1-5`; `guide.ts:1-3`). Importing anything from `simulation.ts`, including `portrait`, evaluates the reading-room plan.

### `stage.ts` (358 lines) — reuse: high (pattern only)

- **In:** `createStage(canvas, camera?, maxPixels?, entry?:View, input?:{looking})` (`:72`); `View` at `:59-70`.
- **Out:** `{render(v,dt,cut):Ear, compose, resize, needsStill, dragLength, rulePoint, gapPixels, pick, reach}` (`:357`).
- **Room data:** all scene construction (`:78-130`), mesh lookups by name (`:131-134`), encounter cameras (`:173-181`), reach and picking (`:302-356`).
- **Transferable:** renderer setup (`:73-76`), `resize` with the pixel cap (`:151-158`), adaptive resolution (`:197-219`), the walking camera (`:183-185`), box culling (`:85-92`, `:240-245`).
- **Coupling to note:** imports `portrait` from `simulation.ts` (`:4`).

### `guide.ts` (317 lines) — reuse: high (design principle and three helpers)

- **In/out:** `createGuide(start:Pose, readerTime:number, tall:number)` (`:173`) returns `{advance(dt,p,t,tall)}` (`:316`), which yields `{dx,dz,yaw,pitch,done,progress}` (`:192`, `:300-306`).
- **Exact-pose handover works because** the guide only proposes steps to the same solver (`simulation.ts:128-144`) and `explore()` ends the tour without touching `v.pose` (`simulation.ts:25-35`).
- **Room data:** constants at `:6-17`, plus `approach`, `crossing`, `shelfSide`, `stepAside` (`:26-120`). It is the only caller of `route()` (`:186`).
- **Generic but private:** `rounded` (`:39`), `track` speed profile (`:122`), `follow` (`:167`). Only `createGuide` is exported.

### `sound.ts` (531 lines) — reuse: medium to high

- **Out:** `createScore(ctx:BaseAudioContext, seed=0x41e7a) → {update(frame,at), volume(on,at), rub, dial, chime}` (`:230`, `:457`); `createSound(onChange?) → {toggle, update, pause, dial, rub, chime, dispose}` (`:462`, `:509`); `finalPlant` (`:8`).
- **Explicit clocks:** `update(frame, at)` takes simulation time in the frame and audio time as `at` (`:323`); the score runs on an `OfflineAudioContext` in a test (`tests/audio.spec.ts:107-109`).
- **Room data:** imports `hall`, `columns`, `stations`, `exchangeTime`, `readerFoot`, `readerTiming` (`:1-3`); reflection distances and heights (`:283-284`); fixed sources (`:320`); column and desk sounds (`:336`, `:372`, `:405-406`).
- **Opt-in:** the `AudioContext` is created inside `toggle()` (`:475-485`).

### `captions.ts` (43 lines) — reuse: low

- `direction(ear, source)` is pure (`:6-13`). `createCaptions(container) → {update(SoundFrame), clear}` (`:15-42`). The strings name the reader (`:37`).

### `cadence.ts` (63 lines) — reuse: none for the visitor half

- `createCadence() → {reset, advance(time,dt,body,travel,owner,previousReader,readerTime):Contact[]}` (`:11-62`).
- Visitor footfalls come from accumulated resolved travel (`:23-36`) and need no room data. The reader half (`:40-59`) is skipped when `readerTime > previousReader` is false (`:40`), so passing `0, 0` uses only the visitor half.

### `gait.ts` (38 lines) — reuse: none needed (reader only)

- `readerPath(t)`, `readerTiming`, `footprint`, `readerFoot` (`:15-38`), all from `hall` constants (`:5-11`).

### Others

- `range.ts:4` `guardRange(input)`: generic touch-slider guard.
- `evidence.ts`, `catalogue.ts`, `lost.ts`, `instrument.ts`, `illustration.ts`: the three encounters. They depend on DOM ids in `index.html` (for example `catalogue.ts:28-54`) and on `hall.tableZ`. The brief keeps them "where they fit" and secondary (`docs/production/BRIEF.md:49`).

---

## 5. Tests

`playwright.config.ts:5-9`: `testDir:'./tests'`, `workers:1`, headless, service workers blocked. No `webServer`, no `baseURL`, no projects. **No spec uses a dev server, a file URL or `dist/` on disk.** Every browser test either builds in memory with Vite and injects the result, or serves the in-memory build through `page.route`.

70 tests: 37 run only in Node, 33 open a page **(derived from the test signatures)**.

| Spec | Tests | How it loads code | What it asserts | Bound to the current room? |
| --- | --- | --- | --- | --- |
| `tests/visit.spec.ts` (257 lines) | 4 browser | In-memory production build of `apps/web` with `configFile:false`, `base:'./'`, `write:false` (`:15-18`). Outputs are keyed under the fictitious origin `entry = 'https://alejandria.test/index.html'` (`:8`, `:23`) and served by `page.route('**/*', …)`, everything else is 404 (`:32`). Waits up to 60 s for `#loading` to hide (`:34`). | Full flows on the real app: click and drag on the bronze scale at fixed pixel coordinates (`:53-82`), keyboard measure and comparison (`:85-158`), touch after a forced `WEBGL_lose_context` (`:172-195`), and the no-WebGL path by proxying `HTMLCanvasElement.prototype.getContext` to return `null` (`:203-250`). Expects `31.58`, `250,000`, `252,000`, `5040` and no page errors (`:37-39`). | **Yes, totally.** `index.html` ids, `main.ts`, scene framing in pixels. |
| `tests/encounters.spec.ts` (365) | 1 Node, 7 browser | Reads `apps/web/index.html`, keeps the text before the first `<script>` and drops the `<picture>` (`:38-39`). Bundles a virtual module exporting `createRoll`, `catalogue`, `createInstrument`, `Scene` plus `style.css` as IIFE `Encounters` (`:41-51`), then `setContent(shell)` (`:59-63`). | Roll and catalogue behaviour at several viewports with fixed touch coordinates; instrument mesh buffers (`:75-365`). | **Yes.** DOM ids, `style.css`, `lost.css`, encounter modules. |
| `tests/navigation.spec.ts` (379) | 15 Node, 1 browser | Node imports of `gait`, `greybox`, `layout`, `navigation`, `simulation`, `world` and three (`:1-10`). One browser test bundles `scripts/review/solids.ts` as IIFE `Solids` (`:159-169`). | Detour of 45.8 m at five frame intervals (`:17-42`), 8 `base` and 6 `desk` groups in the greybox (`:46-47`), sweep distances per obstacle (`:50-63`), slides, restore, rejoin, mesh-versus-footprint fit (`:171-178`). | **Yes.** Exact coordinates and distances. |
| `tests/guide.spec.ts` (269) | 7 Node | Node imports (`:1-5`). | Tour route, pause and takeover keeping the displayed pose, rejoin cases, clearances (`:26-219`). | **Yes.** |
| `tests/simulation.spec.ts` (76) | 3 Node | Node imports (`:1-5`). | Independent reader gait, no extra step on transfer, late command in a 400 ms frame (`:7-61`). | **Yes.** |
| `tests/audio.spec.ts` (208) | 3 Node, 2 browser | Node imports including a value import of `sound.ts` (`:3-8`); bundles `src/sound.ts` as IIFE `Hall` (`:93-94`). | Contact timing at several rates, no invented impacts, `OfflineAudioContext` renders, opt-in and retry (`:20-159`). | **Yes** (reader timings, coordinates). |
| `tests/captions.spec.ts` (25) | 1 Node | Node import of `captions.ts` (`:2`). | Caption wording and direction (`:5`). | Strings only. |
| `tests/evidence.spec.ts` (78) | 7 Node | Node import of `evidence.ts` (`:2`). | Triangle maths and catalogue answers (`:4-70`). | Encounter content, not geometry. |
| `tests/reader.spec.ts` (42) | 1 browser | Bundles `scripts/character/probe.ts` as IIFE `Body` (`:6-9`). | 24 heel impacts, garment clearance, yielding (`:17-41`). | **Yes** (reader, stacks). |
| `tests/controls.spec.ts` (460) | 17 browser | Bundles `apps/web/src/controls.ts` as IIFE `LibraryInput` with its CSS (`:18-29`), injects into a stand-in page with `#view` and `#stick` (`:31-47`). | Keyboard, pointer, two-thumb touch, pinch, focus, interruption (`:80-433`). Three tests are generated for ids `discover`, `openRoll`, `go` (`:140`), two for pinch modes (`:317`). | **No.** |
| `tests/environment.spec.ts` (33) | 1 browser | Bundles `tests/probe.ts` as IIFE `Probe` (`:7-13`). | `Probe.checkWebGL()` is true on a desktop and a touch page (`:19-28`). | **No.** |

**`tests/probe.ts`** (11 lines): `checkWebGL()` builds a bare `WebGLRenderer`, returns whether its context is a `WebGL2RenderingContext`, then disposes it (`:4-10`). It is also reused by the manual preflight (`docs/production/checks/preflight.py:47-48`).

**Window hooks and observers.**

- The app exposes none: no `window.__*`, `globalThis.*` or trace object in `apps/web/src` or `index.html` (grep).
- What the app does publish: marks `alex:shell`, `alex:queued` (`apps/web/index.html:279`, `:243`), `alex:module`, `alex:enter`, `alex:constructed`, `alex:draw`, `alex:motion`, `alex:interactive` or `alex:illustrated`, `alex:next` (`main.ts:16`, `:171`, `:192`, `:659`, `:608`, `:611`, `:543`, `:545`); the `alex:ready` event (`main.ts:542`); attributes `data-boot`, `data-intent`, `data-phase`, `data-mode` (`apps/web/index.html:28`, `:242`; `main.ts:144-145`).
- Test-side globals created by the harnesses: `window.LibraryInput`, `window.inputs`, `window.findings` (`tests/controls.spec.ts:10-16`, `:48-55`); `window.Encounters`, `window.paper`, `window.resetCatalogue` (`tests/encounters.spec.ts:28-35`, `:69-70`); IIFE globals `Probe`, `Solids`, `Body`, `Hall`.
- External observers used by manual studies, injected before page scripts and never shipped: `scripts/review/observe.mjs:3-10` (`window.visitTrace`; recovers the camera from the submitted view matrix) and `scripts/benchmark/probe.mjs:7`, `:45-67` (`window.__hallTrace`; wraps `getUniformLocation`, `useProgram`, `bindFramebuffer`, `uniformMatrix4fv` on `WebGL2RenderingContext.prototype`, keyed on canvas id `view` and the uniform name `viewMatrix`).

**Byte budgets in tests:** none. `grep` for 650 finds only docs and `scripts/benchmark/report.mjs:182`, `:249-252`.

**What also gets typechecked.** `tsconfig.json:14` includes `apps/web` and `tests`. Two specs type-import script probes (`tests/navigation.spec.ts:8`, `tests/reader.spec.ts:3`), so `scripts/review/solids.ts`, `scripts/character/probe.ts` and `scripts/character/clearance.ts` are checked transitively. Options are strict with `noUncheckedIndexedAccess` and `verbatimModuleSyntax` (`tsconfig.json:8-10`).

---

## 6. Build and packaging

**Vite config** (`apps/web/vite.config.mjs`, 24 lines). "One local entry, no imports to preload" (`:1`). `build.modulePreload:false` (`:5`). One build-only plugin, `three-core-modules` (`:6-23`), marks three's core as side-effectful (`:11-12`) and replaces `three/build/three.core.js` with re-exports from the source modules so tree-shaking works per file (`:14-22`). Its export list is fixed (`:16-20`).

**Scripts** (`apps/web/package.json:10`): `dev: vite`, `build: vite build --base=./`, `offline: npm run build && node offline.mjs`.

**`npm run build` emits** `apps/web/dist/index.html` and relative assets (`README.md:26`). The committed copy in `play/Web` shows the shape: `index.html` (16,910 B), `assets/index-CgQg38U-.js` (1,081,311 B), `assets/index-BLBGMqrA.css` (31,909 B), `assets/Display-hall-6KN-X0WH.woff` (9,160 B) and the four arrival WebP files copied from `apps/web/public/` (`ls -la play/Web`). `dist/` is ignored by git and does not exist in this checkout.

**`npm run offline` emits** `apps/web/dist/Alejandria.html` (`apps/web/offline.mjs:34`). Its assumptions:

| Assumption | Line |
| --- | --- |
| `dist/index.html` contains exactly the patterns `<script type="module" crossorigin src=…>` and `<link rel="stylesheet" crossorigin href=…>` | `offline.mjs:9-11` |
| A second in-memory build with `mode:'inline'` (this one does load `vite.config.mjs`) yields exactly one chunk, and it is an entry | `offline.mjs:14-16` |
| The stylesheet references one `./Display-*.woff` | `offline.mjs:19-21` |
| Licences come from `src/fonts/OFL.txt` and `node_modules/three/LICENSE` | `offline.mjs:22-27` |
| All four `arrival-*.webp` exist in `dist/` and are referenced in the HTML | `offline.mjs:28-33` |

The release recipe copies `dist` to `ROOT/Web`, moves `Alejandria.html` beside it and adds the two licence files (`docs/living-library.md:47-58`).

**`play/`**: `Alejandria.html` (1,421,563 B), `Web/` as above with `OFL.txt` and `Three-LICENSE.txt`, and `SHA256SUMS` with 11 entries. `play/.gitattributes` marks the files generated and binary. The README links the single file for offline play (`README.md:5`).

**`docs/production/baseline/`**: the archived earlier site `Web/` (`index.html` 11,765 B, `assets/index-DAAvsDY2.js` 875,183 B, a 15,407 B stylesheet, a 25,756 B font, two arrival images, licences) plus measurement records (`before.json`, `after.json`, `shot.json`, `walk.json`, `renders-wide.json`, `summary.txt`, `bronze.txt`). `docs/production/SHA256SUMS` lists 13 files: the eight baseline `Web` files, `baseline/shot.json`, `fixtures.json`, `records/contacts.json`, `reference/Evidence.json`, `reference/Original-walk.m4a`.

**Hash checks.**

- Both lists verify against the files on disk today: `shasum -a 256 -c` reports OK for all 11 entries in `play/` and all 13 in `docs/production/`.
- **Nothing automatic compares hashes.** Neither the workflow nor `scripts/check`, `scripts/test`, `scripts/setup` or any npm script mentions `play/`, `docs/production` or `SHA256SUMS` (grep).
- The only code that reads a `SHA256SUMS` file is the manual benchmark: `scripts/benchmark/site.mjs:17-22` checks `fixtures.json`, and `:38` checks every baseline `Web` file, when a person runs `scripts/benchmark/run.mjs` with a kit directory. `docs/production` has the kit layout it expects (inference from `site.mjs:18-20` and `run.mjs:35`).
- `scripts/challenge/run.mjs:65`, `:201-203` hashes its inputs before and after its own run; it does not read `SHA256SUMS`.
- The manual restore check is `sha256sum -c SHA256SUMS` (`docs/living-library.md:62`).
- Not verified: whether `play/` equals a build of the current HEAD. That needs a build.

---

## 7. `scripts/`

**CI runs none of these directly.** Three files are compiled into Playwright tests and therefore do run in CI: `scripts/review/solids.ts` (`tests/navigation.spec.ts:162`), `scripts/character/probe.ts` with `scripts/character/clearance.ts` (`tests/reader.spec.ts:8`; `scripts/character/probe.ts:2`). No script needs Blender. Most browser studies launch Chromium with SwiftShader and so need the Playwright browser; several import app source, so they break if exports change.

**`scripts/check`, `scripts/test`, `scripts/setup`** (the CI chain). `check` verifies required files, that `CLAUDE.md` imports `@AGENTS.md`, that no tracked or untracked non-ignored file looks like a secret, then execs `scripts/test` (`scripts/check:8-29`). `test` runs `setup` then `npm run check` (`scripts/test:4-5`). `setup` runs `npm ci` and installs the Chromium headless shell, with system packages on GitHub Actions (`scripts/setup:5-10`). Needs network for `npm ci` and the browser download.

**`scripts/ask-astra`**. A wrapper for a read-only review through the Codex CLI. Needs that CLI and network. Named in the brief as the reviewer channel (`docs/production/BRIEF.md:68`). Not CI.

**`scripts/benchmark/`** (`run.mjs` 161, `probe.mjs` 198, `site.mjs` 71, `detail.mjs` 85, `report.mjs` 253, `README.md`). Paired cold-start and walking measurements of a baseline and a candidate `Web` folder. Serves both from a loopback HTTP server with gzip level 9 (`site.mjs:8`, `:36`, `:54-71`), throttles the network through CDP (`run.mjs:86-91`), drives real keyboard input through a CDP binding (`run.mjs:93-116`), reads the camera from WebGL uniforms (`probe.mjs:45-67`). Requires a kit directory with `SHA256SUMS`, `fixtures.json`, `baseline/Web` (`site.mjs:17-22`), a built candidate containing `id="tour"` (`site.mjs:41`), Playwright Chromium and permission to bind a local port. Exits non-zero above 650,000 encoded bytes (`report.mjs:249-252`). Hard-codes the table position (`probe.mjs:73`). Not CI.

**`scripts/challenge/`** (`run.mjs` 204, `visits.mjs` 697, `lifecycle.mjs` 176, `pair.mjs` 27, `pair.test.mjs` 27, `README.md`). Black-box trials against a built `Web` folder and `Alejandria.html` with the network off (`run.mjs:74-78`). First proves the two editions are the same code: exactly one JS, one CSS, one font (`run.mjs:40-52`), the offline script equals the Web script except for the documented one-frame startup difference (`pair.mjs:6-16`), the four images are embedded (`run.mjs:53-55`), licences present (`run.mjs:56-62`). Then replays visits including blocked script, missing image, no WebGL, reduced motion, no script (`run.mjs:71-181`; `visits.mjs`). `pair.test.mjs` is a `node --test` unit test that CI does not run. Needs a prior build and Playwright Chromium. Not CI.

**`scripts/character/`** (`probe.ts` 201, `clearance.ts` 58, `studies.mjs` 175). `probe.ts` measures the reader's real meshes: heel contacts, garment clearance, hand reach (`probe.ts:7-9`); it is the CI-covered probe. `studies.mjs` renders character stills and clips through Vite and Chromium and encodes with FFmpeg (`studies.mjs:3-4`, `:167`). Not CI.

**`scripts/environment/`** (`aperture.mjs` 65, `inlay-study.mjs` 87, `shadow-study.mjs` 131, `stock-study.mjs` 155, `studies.mjs` 175). Diagnostics on the real scene builders: sun ray clearance through the ceiling opening (`aperture.mjs:1-2`), floor inlay coverage of the shader (`inlay-study.mjs:1-3`), the analytic moving shadow against projected triangles (`shadow-study.mjs:1-3`), shelf stock and hand envelope (`stock-study.mjs:1-2`), fixed-exposure views from named poses (`studies.mjs:1-2`, `:10-18`). Need Vite and Playwright Chromium. Not CI.

**`scripts/light/`** (`sun.mjs` 97, `occupants.mjs` 105, `studies.mjs` 179, `lettering.py` 23, `bounce/`). The bakers. `sun.mjs` rasterises the scene into the sun-depth atlas in a browser and deflates it (`sun.mjs:1-8`); `occupants.mjs` bakes table-group visibility (`occupants.mjs:1-3`); `studies.mjs` renders posters and a fixed-timestep film and calls the sound renderer (`studies.mjs:1-2`, `:104`); `lettering.py` subsets the display font and needs Python `fontTools` (`lettering.py:6-8`). `bounce/` is a C++ CPU path tracer for the irradiance volume, built with `g++ -O3 -std=c++17 -fopenmp` (`scripts/light/bounce/README.md:40`; `bake.cpp:1`), packed by `pack.py` (Python standard library, `pack.py:1-9`) and verified by `verify.mjs` against `limits.json` (`verify.mjs:16-18`). Not CI.

**`scripts/review/`** (44 files). The evidence tooling from the previous production round.
- Shared pieces: `observe.mjs` (injected observer), `software.mjs` (SwiftShader or, with `ALEX_MESA=1`, a Mesa software driver: `software.mjs:3-12`), `stage.mjs` (a harness that builds the real stage: `stage.mjs:1-13`), `plan-geometry.mjs`, `playback.html`.
- Pure Node solver studies importing app source through a resolver hook: `chords.mjs`, `jitter.mjs`, `rejoin.mjs`, `detour-check.mjs`, `route.mjs`, `plan.mjs` (for example `chords.mjs:5-14`).
- `integrity.mjs` (287 lines): asserts evidence constants, encounter behaviour with a fake DOM, the structure of `Alejandria.html` when present (`integrity.mjs:208-217`), reader contact counts and source-text patterns (`:254-258`). Needs a kit path (`:10`, `:14-15`).
- Packaged-file trials with trusted input: `arrows.mjs`, `delayed.mjs`, `first-steps.mjs`, `focus.mjs`, `gestures.mjs`, `manual.mjs`, `opening.mjs`, `orbit.mjs`, `orders.mjs`, `panels.mjs`, `plates.mjs`, `portable.mjs`, `presence.mjs`, `responsiveness.mjs`, `ruler.cjs`, `slow-walk.mjs`, `tab-stability.mjs`, `ten.mjs`, `transfers.mjs`, `verifyturn.mjs`, `entry-layout.mjs`, `angles.mjs`. They take a built `Alejandria.html` and a fresh output folder.
- Film and audio: `render-detour.mjs`, `detour.mjs`, `detour-stage.mjs`, `encode-guide.mjs` (FFmpeg and ffprobe: `encode-guide.mjs:48`, `:56`), `encode-visit.py` and `check-recording.py` (Python with NumPy, FFmpeg, ffprobe: `encode-visit.py:5-7`, `:194`, `:201`), `playback.mjs`, `check-playback.mjs`, `contact-sources.mjs`.
- `solids.ts` is the CI-covered footprint probe.
- Usage is listed at `docs/living-library.md:11-23`. Not CI apart from `solids.ts`.

**`scripts/sound/`** (`render.mjs` 179, `study.mjs` 175, `measure.mjs` 165, `sync.mjs` 140, `live.mjs` 135, `scenes.mjs` 116, `check.mjs` 79, `booklet.mjs` 57, `index.html`, `listen.md`). Offline Web Audio rendering of the production score in Chromium (`render.mjs:1-4`), level and spectrum measurement through FFmpeg (`measure.mjs:5-9`), A/V sync checks with ffprobe (`sync.mjs:29-47`), a live `AudioContext` probe (`live.mjs:3-5`), and a static listening booklet (`booklet.mjs:5-6`; `index.html`). `scenes.mjs` imports `simulation`, `cadence`, `gait`, `world` (`scenes.mjs:3-6`). Not CI.

**`scripts/blind_review.py`** (127 lines). Prepares and tallies three blind preference ballots over paired captures. Python 3.8+ standard library only (`blind_review.py:2`). Not CI.

**`apps/web/scripts/rebuild-surfaces.cjs`** (126 lines). Regenerates the two baked surface images in `surfaces.ts` from the procedural painters; writes only with `--write` (`rebuild-surfaces.cjs:1-2`, `:12`). Needs Vite and Playwright from the root `node_modules` (`:10-11`). Not CI.

**`docs/production/checks/`** (manual, related). `preflight.py` is a read-only capability audit that already probes what the new brief needs: `GLTFLoader`, `KTX2Loader` and the meshopt decoder import from three's addons (`preflight.py:51-56`), Blender with a Cycles bake operator and the glTF exporter (`:79-87`, `:107-108`, `:119-120`), FFmpeg encoders (`:109-113`), and the optional CLIs `toktx`, `gltf-transform`, `gltfpack` (`:114`). The other files (`early.cjs`, `first-frame.cjs`, `first-catalogue.cjs`, `recovery.cjs`, `traverse.cjs`, `visit.cjs`, `contacts.cjs`, `bronze.mjs`) are earlier acceptance probes against `apps/web/dist` or a packaged file. `docs/production/env.sh` selects a pinned Node and browser path under `/workspace/.tools` when present.

---

## 8. Recommendation

### 8.1 Strategy in one paragraph

Add the monumental greybox as a **second HTML entry in the same Vite root, with its own module graph and its own build**, and leave `index.html`, `main.ts`, `style.css` and `vite.config.mjs` byte-identical. Share code only through small, pure engine modules extracted in place behind unchanged exports. Describe the new world as **data** (footprints with heights, bounds, start pose) from which both the collision plan and the greybox meshes are generated. Flip the default later by swapping which HTML is `index.html`, and rewrite the room-specific tests at that moment, on purpose.

Why this is the lowest risk:

- The four full-app tests build only `apps/web/index.html`: Vite's default input is `index.html` when none is configured (`node_modules/vite/dist/node/chunks/node.js:35473`), and the test passes `configFile:false` (`tests/visit.spec.ts:15-18`). A new `apps/web/monumental.html` cannot affect them.
- The Vite dev server serves any HTML file under its root, so `http://localhost:5173/monumental.html` works with the existing `dev` script and no config change (standard Vite multi-page behaviour; not run here).
- The Node-level tests pin the engine numerically, so the two refactors below either stay bit-identical or fail loudly.
- It follows the brief: "One branch per change, draft PRs and `./scripts/check` green before merging" (`docs/production/BRIEF.md:84`).

### 8.2 The seams

| Seam | Today | For the new world |
| --- | --- | --- |
| **World data** | `Footprint[]` filled at import (`layout.ts:20-59`) | A second data module, for example `src/monumental/layout.ts`, exporting footprints with an added optional `height`, plus `bounds`, `start`, `eye`, `speed`. Dimensions from the brief: columns about 20 m, clear height 35–45 m, axis at least 150 m (`docs/production/BRIEF.md:40`). |
| **Collision** | Module singleton (`navigation.ts:12`) | `createNavigation(world)` instance (refactor B). |
| **Greybox meshes** | `greybox(scene)` reads the global plan and a per-kind height table (`greybox.ts:8`, `:21-25`) | Same builder with parameters, defaults unchanged. Use `InstancedMesh` for repeated columns. |
| **Input** | `createControls(canvas, actions)` (`controls.ts:11`) | Unchanged. |
| **Walk simulation** | Inside `createVisit` (`simulation.ts:36-39`, `:103-123`, `:136-144`) | A slim `createWalk({nav,start,speed})` returning `{v, look, advance(dt,input,idleLead), brake}`. Visitor footfalls from `createCadence()` (`cadence.ts:23-36`). |
| **Stage** | `createStage` (`stage.ts:72`) | A greybox stage exposing the same three methods the loop needs: `render(view,dt,cut):Ear`, `resize()`, `needsStill(time)` (`stage.ts:357`). Reuse the renderer settings and pixel cap (`stage.ts:73-76`, `:151-158`). |
| **Frame loop** | `tick` (`main.ts:548-647`) | Same order, without encounters: clamp dt, sample input, advance, render when dirty or moving, `ready()` once. One loop only (`docs/production/CONTRACT.md:9`). |
| **Shell and early input** | Inline script (`apps/web/index.html:186-281`) | Copy it into the new HTML minus `framePlate` (`:211-231`). Keep the ids it touches (`visit`, `go`, `tour`, `direct`, `loading`, `notice`, `pending`, `rescue`, `read`, `retry`, `study`), the `data-boot` and `data-intent` attributes, the `alex:ready` event and the `alex:*` marks, so the review tooling vocabulary carries over (`scripts/challenge/run.mjs:138-146`). |
| **Probe and fallback** | `start()` and `fallback()` (`main.ts:651-675`, `:476-490`) | Same three triggers (section 1.4). For M0 the cheapest honest fallback is a notice plus the static reading view and a link to the legacy illustrated visit, which is complete and tested (`tests/visit.spec.ts:203-250`). Bring `#flat` and `illustrate()` across when the new world becomes the default. |

Proposed factory shape for collision (the only new public interface):

```ts
export interface NavWorld {
  footprints: readonly Footprint[]     // order is significant
  bodyRadius: number                   // .28 today (navigation.ts:4)
  inside(p: Point): boolean            // navigation.ts:106
  home: Point                          // navigation.ts:179
  waypoints?: () => Point[]            // navigation.ts:304-305
  companion?: { separation(p: Point): number }   // navigation.ts:16-18
}
export function createNavigation(world: NavWorld):
  { clear, safe, move, apart, stepFrom, route, readerClear, separation }
```

### 8.3 Refactors, smallest first (one PR each, existing suite as the gate)

**A. Move `portrait` to a neutral module.** Create `lens.ts` with the one-liner from `simulation.ts:11` and re-export it from `simulation.ts`, so `stage.ts:4`, `main.ts:11`, `tests/guide.spec.ts:4` and `scripts/review/stage.mjs:3` keep working. Purpose: the new stage can use `portrait` without evaluating `simulation → guide → navigation → layout`. Behaviour change: none.

**B. Turn `navigation.ts` into a factory with a default instance.** Move the bodies verbatim into `createNavigation` (in `nav-core.ts`); `navigation.ts` constructs the reading-room instance and re-exports the same names. Guarded by 25 Node tests with exact tolerances (15 in `tests/navigation.spec.ts`, 7 in `tests/guide.spec.ts`, 3 in `tests/simulation.spec.ts`) plus the three Node audio tests. Keep these invariants or the numbers move:

1. Do not reorder `footprints`. Ties in `sweep` resolve by first hit (`navigation.ts:83`, `:89`), and node order decides ties in `search` (`:336`).
2. One `hit` scratch object per instance. `stepFrom` reads `hit.nx/nz` left behind by `apart()` (`navigation.ts:282`, `:246-249`).
3. Keep the lazy caches per instance (`:176`, `:299-300`).
4. Keep the exported names used elsewhere: `bodyRadius`, `separation` (`greybox.ts:4`; `guide.ts:2`; `scripts/review/chords.mjs:11`), `clear`, `safe` (`scripts/review/rejoin.mjs:11`; `scripts/review/detour-check.mjs:14`; `scripts/review/stage.mjs:5`).
5. Keep the first-pass bounds check in `move()` (`:218`).

**C. Parametrise `greybox()`.** `greybox(scene, plan = footprints, heights = defaults)`. `tests/navigation.spec.ts:17-48` keeps calling `greybox(scene)` and asserting 8 bases and 6 desks. Add optional `height` to `Footprint` (`layout.ts:20-26`); additive.

**D. Add the new world** (pure addition): `apps/web/monumental.html`, `apps/web/src/monumental/{layout,walk,stage,main}.ts`, and new specs:
- A Node spec that walks the full axis with `move()` at the five frame intervals used today (`tests/navigation.spec.ts:24`), asserts no tunnelling and checks the dimensions against the brief. Milliseconds, no GPU.
- One browser spec that serves an in-memory build of `monumental.html` exactly like `tests/visit.spec.ts:14-35` (add `build.rolldownOptions.input`; pass an absolute path as `tests/encounters.spec.ts:36` does, since Vite only resolves its own default against the root at `node_modules/vite/dist/node/chunks/node.js:35473`), holds W and sees the pose change, then repeats with `getContext('webgl2')` returning `null` (`tests/visit.spec.ts:204-210`) and expects the fallback. Small viewport, because SwiftShader "may take several seconds per frame" (`tests/visit.spec.ts:86`).

**Later, when needed:** extract the shared walk integrator out of `simulation.ts`; extract renderer setup out of `stage.ts`; give `createScore` an acoustics argument defaulting to the reading room (`sound.ts:230`, `:283-284`, `:320`); export `track`, `rounded`, `follow` from `guide.ts`; split the instrument drawing constants so the fallback does not bundle three (`illustration.ts:2`).

If B slips, D can start with a private copy of the solver and converge afterwards. I recommend B first because exact tests already exist to prove it.

### 8.4 Building and shipping the second entry

- **Never put both entries in one build.** Shared modules would be split into shared chunks. That breaks the single-chunk check (`apps/web/offline.mjs:16`), the "single local module" start-up (`docs/living-library.md:39`), the script comparison (`scripts/challenge/pair.mjs:6-16`) and the stray-file check (`scripts/challenge/run.mjs:51-52`).
- Give the new world its own config file and output folder, invoked explicitly (`vite build --config …`). In Vite 8 the option is `build.rolldownOptions.input`, with `rollupOptions` kept as an alias (`node_modules/vite/dist/node/chunks/node.js:35473`, `:4500`).
- Start that config **without** the `three-core-modules` plugin. Its export list is fixed (`apps/web/vite.config.mjs:16-20`) and was written for this app's imports; `three/webgpu` or loaders may need symbols it does not re-export (inference; verify before adopting).
- Keep new heavy assets out of `apps/web/public/`. That folder is copied into the legacy `dist/` (the arrival images arrive that way: `apps/web/offline.mjs:28-29`), and the benchmark reads every file in a `Web` folder into memory (`scripts/benchmark/site.mjs:28-44`). Give the new config its own `publicDir`. M0 needs no assets at all.
- A separate workspace app (`apps/hall`) is the cleaner end state once assets reach tens of megabytes (`docs/production/BRIEF.md:22`, `:62`). I would not start there: it changes the lockfile and `tsconfig.json:14`, and sharing engine code would mean either cross-app relative imports or moving files that about 40 test and script import lines point at.

### 8.5 Traps

**Shared singletons and module-level state**
- `layout.ts:27-59` mutates an exported array at import; `navigation.ts:12` snapshots it.
- `guide.ts:6-17` and `sound.ts:7` compute room constants at import.
- `main.ts` has side effects at module scope: DOM lookups (`:17-30`), `createVisit` (`:33`), baked-map decoding (`:650`), start scheduling (`:678-679`). Never import it from the new entry.
- `import type` from `world.ts` is free; a value import pulls in `hall` and `anchors` (`world.ts:2-15`).

**Tests that reach into source**
- 37 Node tests import modules directly. Those modules must stay free of DOM access and CSS imports at module scope. `sound.ts` is value-imported in Node (`tests/audio.spec.ts:7`).
- `tests/encounters.spec.ts:38` cuts `index.html` at the first `<script>`. Adding any plain `<script>` above line 186, or renaming an id, breaks seven tests that use fixed touch coordinates. The manual challenge also requires exactly one inline `<script>` in `index.html` (`scripts/challenge/pair.mjs:25-26`).
- `tests/encounters.spec.ts:44` bundles `style.css`. Editing shared CSS for the new shell can shift those coordinates. Give the new shell its own stylesheet.
- Typecheck covers `apps/web`, `tests` and three script probes (section 5). Signature changes to `createRoom`, `createScholars`, `createInstrument`, `createReader`, `createStacks`, `prepareSurfaces`, `footprints`, `readerFoot`, `readerTiming` fail `tsc` (`scripts/review/solids.ts:1-7`; `scripts/character/probe.ts:1-5`).

**Offline packaging and manual tools**
- `apps/web/offline.mjs` assumptions (section 6). The acceptance notes already allow changing it when needed (`docs/production/ACCEPTANCE.md:33`).
- Manual tools assume the reading room: `id="tour"` (`scripts/benchmark/site.mjs:41`; `scripts/challenge/run.mjs:38-39`), the double-frame start (`scripts/challenge/pair.mjs:7-8`; `main.ts:678-679`), the table position (`scripts/benchmark/probe.mjs:73`), the 650,000-byte gate (`scripts/benchmark/report.mjs:249-252`). The brief replaces that cap (`docs/production/BRIEF.md:62`), so these tools need new-world editions. None is in CI.
- `play/` and `docs/production/baseline/` are frozen, hash-listed artefacts. Do not regenerate them as a side effect.

**Scale**
- **Fog.** `FogExp2` density 0.0155 (`room.ts:46`) gives a fog factor of 1 − exp(−(0.0155 × 150)²) ≈ 0.995 at 150 m **(derived)**.
- **Depth range.** Far plane 260 m (`stage.ts:72`), sky radius 214 m, water 344 m (`harbour.ts:30`, `:79`). A Pharos of 100–140 m on the horizon (`docs/production/BRIEF.md:37`) needs a much larger range or a painted backdrop. three exposes `reversedDepthBuffer` (`node_modules/three/src/renderers/WebGLRenderer.js:84`) if precision becomes a problem.
- **Speed.** 150 m at 1.25 m/s is 120 s one way **(derived)**. The contract fixes 1.25 m/s (`docs/production/CONTRACT.md:8`). Decide on a run key, a faster nominal pace or reliance on the guided walk before tuning the blockout.
- **Height.** The eye is a constant (`stage.ts:183`). Steps, a raised precinct and galleries are in the brief (`docs/production/BRIEF.md:36`, `:49`, `:57`). Add a `floorY(x,z)` for the camera in M0; overlapping walkable levels need level-aware footprints and are worth deferring.
- **Planner cost.** `safe()` and `route()` precompute quadratic structures (section 4). With hundreds of column footprints the first blocked restore or guide rejoin will stall. Give the new world a grid for `safe()` and an authored coarse graph for the guide.
- **Baked light.** The sun atlas and irradiance volume cover a 10 × 8 × 32 m box (`daylight.ts:323`). Do not call `roomLight` in the new world; use plain lights for the greybox (as `greybox.ts:12-15` does) until lightmaps exist.

**Renderer choice**
- `main.ts:653` probes by creating a WebGL 2 context on the real canvas. A canvas keeps one context type, so a WebGPU path must probe before that call or on a throwaway canvas (inference from the canvas specification).
- The no-WebGL tests work by nulling `getContext('webgl2')` (`tests/visit.spec.ts:204-210`; `scripts/challenge/run.mjs:119-124`). Under WebGPU they would also have to disable `navigator.gpu`.
- The manual observers read the camera from WebGL uniform calls (`scripts/benchmark/probe.mjs:45-67`). They see nothing under WebGPU.
- Stay on `WebGLRenderer` for M0. The brief asks to evaluate WebGPU with a WebGL 2 fallback, not to adopt it yet (`docs/production/BRIEF.md:61`).

**CI and machine**
- The job limit is 10 minutes (`.github/workflows/check.yml:18`) and the suite is serial (`playwright.config.ts:7`). Seven in-memory Vite builds already run. The current duration was not measured here; check it before adding browser specs.
- `scripts/check:14-24` fails on tracked or untracked files named like secrets; relevant once asset pipelines write config files.

### 8.6 Is there a better staging strategy?

Three refinements, not a different route:

1. **Make data the seam, not the renderer.** The contract already says it: "The art geometry is authoritative for collisions. Derive a compact, shared walkable plan and obstruction shapes from authored data" (`docs/production/CONTRACT.md:17`). If M0's world is a data file that feeds both `createNavigation` and the greybox builder, M1 can replace that file with one exported from Blender beside the glTF, and the solver, tests and walk never change. Today the room meshes and the footprints are authored twice and reconciled by a test (section 2.1); do not repeat that at 150 m.
2. **Freeze the reading room as the regression oracle.** Until the flip, the old entry and its 70 tests are the proof that extraction did not change behaviour. At the flip, archive the old entry the way earlier players were archived under `studies/` (`studies/README.md:5-11`) and rewrite `visit.spec.ts` and `encounters.spec.ts` deliberately: "A test of yesterday's HTML cannot pass today's build" (`docs/production/ACCEPTANCE.md:3`).
3. **Settle three parameters before modelling the blockout**, because engine constants encode them: travel speed over the axis, whether any walkable floor is raised or stacked, and the renderer probe order.

A query switch inside `main.ts` is the option to avoid. It edits the one file all four full-app tests exercise, and it needs a dynamic import (which breaks `apps/web/offline.mjs:16`) or it ships both worlds in the one start-up chunk.

M0 itself asks for more than code: "6 to 8 reference frames for the key shots. A greybox of the harbour, walk and great hall at final dimensions that can be walked in the browser. The scale test (question 1) passes with a fresh reviewer" (`docs/production/BRIEF.md:78`). The plan above covers the second sentence.

---

## 9. Limits of this map

- No test, build or server was run. Build output shapes come from `play/Web`, the configs and the docs.
- CI duration and headroom under the 10-minute limit are unknown.
- Read in full: `main.ts`, `world.ts`, `layout.ts`, `greybox.ts`, `navigation.ts`, `controls.ts`, `simulation.ts`, `guide.ts`, `stage.ts`, `room.ts`, `room-floor.ts`, `room-materials.ts`, `daylight.ts`, `irradiance.ts`, `baked-surfaces.ts`, `oculus.ts`, `gait.ts`, `cadence.ts`, `captions.ts`, `range.ts`, `evidence.ts`, `catalogue.ts`, `illustration.ts`, `sound.ts`, every test, every config, `index.html`, `offline.mjs`, the production docs. Skimmed for interfaces only, as instructed: `harbour.ts`, `scholars.ts`, `instrument.ts`, `lost.ts`, `reader*.ts`, `room-stacks.ts`, `actor-surface.ts`. Scripts were read at header level, with `benchmark`, `challenge/run.mjs`, `review/integrity.mjs`, `review/solids.ts` and `checks/preflight.py` read in depth.
- The antialias and WebGPU canvas statements rest on browser specification behaviour, not on a run.
