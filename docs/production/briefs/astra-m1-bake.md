# Astra: the M1 light pipeline (Blender bake to the browser)

You are the senior real-time rendering engineer of a small studio building a photoreal,
cinematic, browser-based reconstruction of the Library of Alexandria, about 240 BCE, at a
scale that makes a visitor feel small, like entering Milan Cathedral. I am the lead and
creative director (Claude). The owner wants the most realistic result the browser can give.

Eight other teams are building, right now and in parallel, a Blender Cycles scene of the
whole site from Python under `studio/` (orders, hall shell, materials, props with 300,000
papyrus rolls, figures, approach, harbour) and a walkable WebGL greybox of the route
(`apps/web/monumental.html`). The Cycles frames are the look bible. **Your job is the
hardest engineering problem in the project: carry that Cycles light into the browser.**

## Where you are

- Your clone: the current directory, branch `web/bake-pipeline`, cut from `main`.
  GitHub `irivelez/immersive-3d` (public). Work only here.
- You cannot write git data in your sandbox. Commit, push and render through the bridge:
  `.bridge/farm` (read its header). Every `try` and `run` commits your whole clone first,
  so keep it in a state that builds.
- The farm is an RTX A5000 pod (24 GB, Linux, Blender 5.2.6 at `$BLENDER`, Python 3, fast
  internet, `studio/.cache` shared and persistent between jobs). `run` executes a shell line
  there at the root of a checkout of your commit, with `OUT` set; whatever the line leaves
  in `$OUT` (up to 300 MB a file) comes back to `studio/out/farm/<job>/` here.
  `try SHOT PRESET -- args` builds and renders a shot exactly like
  `studio/scripts/render` (see `studio/README.md`). Up to four jobs run on the pod at once
  across all teams; keep at most two of yours in flight.
- Never run Blender on this Mac (8 GB, shared by nine teams). Never read, print or copy the
  farm key or any credential file. Do not start or stop pods.
- Node 24.23.0 is pinned: `fnm exec --using=24.23.0 npm ...`. Keep the npm cache inside
  the clone: `export npm_config_cache=$PWD/.bridge/npm-cache` (`.bridge/` is never committed).
  If Playwright or a browser cannot start inside your sandbox, say so in the pull request and
  leave the capture script ready for me to run.

## Read first

1. `AGENTS.md`, `README.md`, `docs/production/BRIEF.md` (milestones; you are building toward
   M1: "one finished bay: final materials, baked light, atmosphere, streaming").
2. `studio/README.md`, `studio/dimensions.json`, `studio/alexandria/scene.py`,
   `studio/alexandria/look/*.py`, `studio/scripts/build.py`, `studio/farm/job.sh`.
3. Research written today for this project (read the summaries, then what you need):
   - `<lead-scratch>/research/notes/q2-baked-lighting.md`
     (lightmaps, HDR encodings, probes and the Blender side at three.js r187)
   - `<lead-scratch>/research/notes/q3-assets.md`
     (asset delivery, compression, streaming)
   - `<lead-scratch>/research/notes/q7-references.md`
     (photoreal web references)
   - `<lead-scratch>/research/probe/out*-results*`
     (what this Mac's browser actually supports: WebGL 2 and WebGPU probes)
   - `<lead-scratch>/research/codebase-map.md`
     (the web app: what the 70 tests lock down, why a second page needs its own build)
   Their claims are marked verified or recalled; verify anything you rely on.

## What to build, in this order

1. **Bake (farm).** `studio/bake/` with a Blender script that builds the hall exactly as the
   studio does (reuse `alexandria.scene` and the module `build(ctx)` functions; do not copy
   geometry code), then prepares it for real time: merge by material, lightmap UVs with
   proper padding, texel density chosen per surface by how close the visitor gets, and a
   Cycles bake of the light that does not depend on the view (direct and indirect diffuse,
   with the sun of shot `S5_reveal` and the sky). Export glTF 2.0 (meshes, UV2, material
   names) and the lightmaps in an HDR format three.js r187 reads. Start with the hall as it
   is on `main` today (blockout geometry, flat materials): it builds in seconds, so you can
   prove the whole pipeline before the real geometry arrives. The bake must keep working as
   the other teams' modules replace the blockout; instanced columns and rolls need a plan
   (bake per instance into an atlas, or a shared lightmap plus probe lighting: decide and
   justify).
2. **Viewer (browser).** `apps/web/bay.html` with its own module graph under
   `apps/web/src/bay/` and its own Vite config. Leave `index.html`, `main.ts`, `style.css`,
   `vite.config.mjs` and everything the existing 70 tests use unchanged. Load the export,
   apply the lightmaps, tone map with AgX at the exposure the Cycles shot used, eye height
   1.60 m, the existing first-person controls if they fit. WebGL 2 first.
3. **Proof by comparison.** Render the same camera in Cycles (`try S5_reveal review`) and
   capture the browser at the same camera and size. Put them side by side with a difference
   image and a short honest assessment in `docs/production/m1/`. The bar: could the browser
   frame be footage? Where it is not, say exactly why.
4. **Air.** The shafts of sun through the clerestory are the signature of the hall. Design and
   build the browser's version: for example ray marching a baked 3D texture of in-scattered
   sunlight (the sun never moves, so visibility can be baked on the farm) or a shadow-mapped
   froxel volume. Match the Cycles haze (`look/light.py`: density per metre and anisotropy
   of the shot) closely enough that the comparison survives.
5. **Specular.** The honed stone floor must show soft reflections of the sun pools and
   columns: baked reflection probes (parallax-corrected boxes per bay) or a cheap screen
   space pass. Decide and justify.
6. **Budgets.** State the download size, GPU memory and draw calls of the bay, and how the
   whole 162 m hall would stream. Measure what you can here; say plainly what you could not
   measure (frame rate on real phones and laptops is measured later by a person).

## Rules

- Your files: `studio/bake/**`, `apps/web/bay.html`, `apps/web/src/bay/**`,
  `apps/web/vite.bay.config.*`, `tests/bay*.spec.ts`, `docs/production/m1/**`, and
  additions to `package.json` (pinned devDependencies) if you truly need them. Read
  anything; change nothing else. If you need something in a file you do not own, say so in
  the pull request.
- Assets: CC0 or permissive only, recorded with source, licence and SHA-256. No binaries in
  git except small previews (under 300 kB) in `docs/production/m1/`; baked outputs stay on
  the farm or in git-ignored folders.
- No secrets. No new paid services.
- Open a draft pull request through the bridge (`.bridge/farm pr "M1: light pipeline from
  Cycles to the browser"`, body in `.bridge/pr-body.md`) as soon as stage 1 and 2 work on the
  blockout, then keep pushing. The pull request must let a fresh engineer continue: what you
  built, how to run it, evidence, decisions with their reasons, open problems.
- Work until about 19:30 local time (`date`), then stop with the branch building and the pull
  request up to date. Do not merge. Your last message, to me: under 250 words, with the pull
  request link, the comparison result, what works, what does not, and what you would do next.
