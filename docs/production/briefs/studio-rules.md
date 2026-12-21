# Studio rules for today's push (every team reads this first)

Goal: a browser experience of the Library of Alexandria that looks like footage, moves like a film and makes the visitor feel small ([BRIEF](docs/production/BRIEF.md)). Judge every result in this order: Scale, Photographic credibility, Cinema.

Repo: <repo>, GitHub irivelez/immersive-3d (public). Read AGENTS.md, docs/production/BRIEF.md and studio/README.md before you start.

## Where to work
- Your own worktree, never the main checkout: `git -C <repo> fetch origin && git -C <repo> worktree add .scratch/wt/<team> -b <branch> origin/main`. git push, gh, worktree commands and farm commands need `dangerouslyDisableSandbox: true`.
- Write only inside the project folder (your worktree and `.scratch/`).
- Merge origin/main into your branch at least every hour and before you stop. Resolve conflicts in your own files. Never rewrite another team's files; say in your PR what you need from them.

## Rendering: never on this Mac
- Never run Blender, renders or bakes locally. Use the farm:
  `cd <worktree> && source <lead-scratch>/farm.env && export FARM_JOB_PREFIX=<team> FARM_OUT=<repo>/.scratch/farm FARM_LOG_LINES=14; studio/farm/try SHOT PRESET -- [--scale 0.5] [--samples 128] [--detail 2] [--set key=value ...]`
  `try` pushes HEAD (commit first, be on a branch), renders on a pod, waits and fetches the JPEG into FARM_OUT. `studio/farm/run '<shell line>'` runs any command in a checkout of your commit on a pod with `$OUT` and `$BLENDER` set and fetches what it leaves in `$OUT`. Run long jobs in the background.
- Presets: draft (640 x 360), review (1920 x 1080, 384 samples), final (3840 x 2160). Use the smallest frame and sample count that answers the question, e.g. `review --scale 0.5 --samples 128`.
- About fifteen teams share three pods (one GPU each, four job slots, one job at a time per GPU); queued jobs wait. Only the lead starts or stops pods.
- Never open, print, copy or log the RunPod key: farm.env only names its path. Nothing secret in the repo, logs or PRs.
- Budget: about $7.9 of GPU for the whole studio today. Stay within your GPU allowance and report the GPU minutes you used.

## Assets and truth
- CC0 or permissive assets only, fetched by script from their public source and recorded in `studio/assets/manifest.json`. No binaries in git except previews (JPEG under 300 kB in `studio/previews/<team>/` or the docs).
- Shared numbers live in `studio/dimensions.json`. Add keys only under your own block and never change an existing key: propose it in your PR.
- Keep evidence and interpretation distinct: say what is attested and what is our design.

## Pull requests
- One draft PR against main (unless your brief names another base), opened early and pushed often. The body says what changed, how you checked it, what is invented and what is still wrong. Add two or three previews and a **How to continue** section that lets another agent resume from a clean checkout.
- `fnm exec --using=24.23.0 ./scripts/check` passes before you stop. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The PR body ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. Don't merge: the lead merges.

## Time (CST; check with `date`)
- Today's push ends at 18:45. Unless your brief says otherwise, have everything pushed by **16:00** (the lead merges then), keep improving until 17:30, push and stop.
- Final message under 150 words: result, PR link, GPU minutes used and what is still wrong.

## Who owns what (don't edit their files)
- ax-shell #28: `spaces/hall_shell.py`, `kit/ceiling.py` (coffers, galleries, far window).
- ax-materials #24: `materials/`. ax-figures #13: `people/`. ax-harbour #15: `spaces/harbour.py`. ax-approach #27: `spaces/approach.py`, `kit/approach_*`.
- ax-props: `props/`. ax-orders: `kit/orders*.py`, `kit/masonry.py`.
- Astra #8 (branch web/bake-pipeline): `studio/bake/`, `apps/web/src/bay/`, `apps/web/vite.bay.config.mjs`, `docs/production/m1/`.
- New today: ax-look (`studio/shots/shots.json`, `alexandria/look/`), ax-film (`studio/film/`, `studio/scripts/film.py`), ax-tour (equirect camera in `look/camera.py`, `apps/web/tour.html`, `apps/web/src/tour/`), ax-sound (`studio/sound/`), ax-shafts (`apps/web/src/bay/shafts*.ts`, PR into web/bake-pipeline), ax-exedra (`spaces/exedra.py`), ax-syssition (`spaces/syssition.py`, `props/dining.py`), ax-delivery (tiers, offline package, measurement, `docs/production/m4/`).
- A new space adds its shot at the end of `shots.json` and registers its module with the smallest possible change to `scene.py`.
