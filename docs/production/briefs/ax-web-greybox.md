# Alexandria web: walkable greybox at final scale

## Background

Repository irivelez/immersive-3d (public): a photorealistic, cinematic, browser-based reconstruction of the Library of Alexandria, about 240 BCE, at a scale that makes a visitor feel small, like entering Milan Cathedral. The existing web app (`apps/web`, Three.js r0.187, WebGL 2, Vite, TypeScript, 70 Playwright tests) is an older, room-sized build. The creative brief `docs/production/BRIEF.md` now asks for milestone M0: a walkable browser greybox of the harbour, the colonnaded walk and the great hall at final dimensions, which must pass a scale test. A Blender studio under `studio/` is being built in parallel by other sessions; it shares one dimensions file, `studio/dimensions.json`, with the browser build. A lead session directs and integrates. You work on the default branch `main` in a cloud session.

## Your task

Build milestone M0's browser deliverable: a walkable greybox of the whole route at final dimensions, as a second page of the existing web app, without changing the behaviour of the current page or breaking its 70 tests.

Start: this session starts from the default branch `main`. Read `AGENTS.md`, `README.md`, `docs/production/BRIEF.md` (milestone table and the three judging questions), `studio/README.md` (section "The frame every module shares") and `studio/dimensions.json`. Then map `apps/web/src` and `tests/`. Create branch `web/monumental-greybox`. Run `./scripts/setup` and `npm run check` first and confirm 70 passing tests.

What an earlier code map of this repository found, to save you time (verify before relying on it):
- Only 4 of the 70 tests load the real app (`tests/visit.spec.ts`); they build `apps/web/index.html` in memory, so a second HTML entry is invisible to them. 7 more tests cut `index.html` at its first script tag and bundle `style.css`, so neither file may change. 37 tests import source modules into Node and assert exact numbers for `navigation`, `simulation`, `guide`, `gait` and `cadence`.
- `controls.ts` is reusable unchanged (it only needs `#view` and `#stick`). `navigation.ts` is a generic flat 2D solver that is bound to the old room at import. `stage.ts` is entirely specific to the old room. `greybox.ts` is already a footprint-driven blockout builder that sits outside the app bundle.
- `apps/web/offline.mjs` requires exactly one entry chunk, so never build both pages into one bundle, never import `main.ts` from the new page, and keep new assets out of `apps/web/public/`.
- Stay on `WebGLRenderer` (WebGL 2) for M0.

Build:
1. A new page `apps/web/monumental.html` with its own module graph under `apps/web/src/monumental/`, and its own Vite build configuration, leaving `index.html`, `main.ts`, `style.css` and `vite.config.mjs` untouched.
2. The world as data, generated from `studio/dimensions.json` (import the JSON; do not copy numbers): quay, the stair up from the quay, the 126 m colonnaded walk with its Doric columns, the forecourt, the podium steps (2.4 m up), the porch of 19.7 m columns, the great door (6.2 m by 13.6 m), and the hall: 162 m long, 16 m nave, two 8.5 m aisles, colonnades of 19.7 m columns on 5.4 m bays, entablature, clerestory with 30 openings a side, ceiling at 30 m, galleries at 7.2 m and 14.2 m, the far wall with its great opening. The studio frame is Z up with +Y down the nave; convert once, in one place, to the web app's frame (Y up, the visitor looking along -Z) and document the mapping in a comment.
3. Walking: first person, eye at 1.60 m, 1.25 m/s (`visitor` block), with the existing controls; collision against the same footprints that generate the meshes; the stair and the podium steps must be climbable (the solver is flat today: add floor heights or ramps in the simplest sound way). Start on the quay looking down the route. Because the walk from quay to hall is about 240 m (over three minutes), add a clearly labelled greybox-only control to jump between stations: quay, walk, forecourt, threshold, mid-hall.
4. Light that shows form and scale, not beauty: a directional sun from the visitor's left at the angles in the `sun` block (use the `hall` sun inside), hemisphere fill, light distance fog matched to the far plane, simple shadows if they are cheap. Neutral grey materials. For scale, place flat 1.68 m human silhouettes at intervals down the nave, on the galleries and in the forecourt.
5. Tests: one Node spec that walks the route through the solver from quay to the far end of the hall and asserts the key dimensions against `studio/dimensions.json`; one small browser spec that loads the page, jumps to the threshold and to mid-hall, and checks it renders without console errors. Keep all 70 existing tests passing.
6. Captures for the scale test: add a script (documented in the pull request) that renders five PNG captures from fixed viewpoints at 1920 x 1080 with Playwright (quay, walk, forecourt, threshold looking into the hall, mid-hall at eye height) into `docs/production/m0/`, each under 400 kB, and commit them. For each capture record the browser, viewport, actual drawing-buffer size and commit in `docs/production/m0/README.md`.

If refactoring a shared module (for example turning `navigation.ts` into `createNavigation(world)` with the old room as the default instance), keep every exported name and every number the existing tests assert.

Check your work by looking at it: open the captures and ask whether a person standing in the nave feels small, whether the 30 m ceiling and the 162 m length read as such, and whether anything is at the wrong size. Fix what is wrong.

Work autonomously; do not ask questions. Decide, and record assumptions. Open a draft pull request against `main` titled "M0: walkable greybox at final dimensions" as soon as the page walks, then keep pushing until everything above is done. `./scripts/check` must pass. In the pull request say what you built, how you verified it, what is unmeasured (this is a headless cloud machine: say plainly that frame rate on real hardware was not measured), and what is still wrong. End with a short summary and the pull request link.
