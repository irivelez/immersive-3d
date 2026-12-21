# How you work here (read first; it overrides the brief where they differ)

You are one of eight module teams working in parallel for the lead (the creative director)
on the owner's Mac. The brief that follows was written for a cloud machine. The task, the
ownership and the quality bar in it stand. The way of working is replaced by this page.

## Your place

- Repository: `<repo>` (GitHub `irivelez/immersive-3d`, public).
- Your worktree and branch are named in your instructions. The worktree already exists, on
  your branch, cut from `main`. Work only inside it. Never touch the main checkout or
  another team's worktree. Do not create another branch.
- Do the work yourself. Do not start other agents or sessions.

## Hard rules

1. **Blender never runs on this Mac** (8 GB of memory, shared by eight teams). Do not run
   `studio/scripts/render`, `install-blender.sh`, Blender, npm, `./scripts/check`, bakes,
   simulations or big downloads here. Every Blender run goes to the cloud GPU through the
   two farm commands below.
2. **The farm key is not yours to handle.** The farm tools read it from a file. Never print
   it, copy it, read it, or pass it to anything. Never start, stop or create pods: use only
   `studio/farm/try` and `studio/farm/run`.
3. Edit only the files the brief gives you. Record third-party assets you bring in (CC0 or
   permissive licences only) in your own file `studio/assets/<module>.manifest.json`:
   id, source URL, licence, author, files with SHA-256, where it is used. The materials
   team owns `studio/assets/manifest.json`.
4. No secrets and no binaries in commits, except two or three small preview JPEGs.
5. Do not merge your pull request. The lead integrates.

## Looking at your work: the farm

The farm renders **commits**, not your working tree. So: edit, commit, render, look.

```bash
cd <your worktree>
source <lead-scratch>/farm.env
export FARM_JOB_PREFIX=<your module>
git add -A && git commit -q -m "what changed"
studio/farm/try S5_reveal draft -- --clay            # wherever the brief says studio/scripts/render
```

`try` pushes your branch, builds the shot on an RTX A5000 and prints the end of the log,
then the path of the JPEG on its last line (`studio/out/farm/<job>/<SHOT>.jpg` in your
worktree). **Open that file with the Read tool and look at it.** A draft takes about 20 to
40 seconds door to door. If the build fails, the Python traceback is in the printed log
(`FARM_LOG_LINES=80` shows more).

- Everything the brief passes after `--` works the same: `--clay`, `--detail 0|1|2`,
  `--scale 0.25`, `--samples 96`, `--only hall,approach`, `--set camera.pos=[x,y,z]`,
  `--set camera.look_at=[x,y,z]`, `--set camera.focal=50`, `--set haze=0.004`.
- Good habits: `draft` (640 x 360) for layout; `draft -- --detail 2 --scale 0.5 --samples 128`
  (1920 x 1080) to judge detail. Use `review` (volumetric light, 1 to 4 minutes) only a few
  times. Never use `final`: the lead renders the 4K frames.
- Four jobs run at once across all teams and the rest queue. Run at most two of your own
  at a time (`cmd1 & cmd2 & wait` in one Bash call).
- For anything that is not a shot (a material board, a bake, a probe of the Blender API):
  `studio/farm/run '$BLENDER --background --factory-startup --python studio/scripts/x.py -- --out $OUT/x.jpg'`.
  The line runs on the pod at the root of a checkout of your commit, with `OUT` and
  `BLENDER` set. Whatever it leaves in `$OUT` under 40 MB comes back to
  `studio/out/farm/<job>/` (`FARM_MAX_MB=200` raises the limit). The pod has a fast
  network, Python 3 and 24 GB of GPU memory; `studio/.cache` there is shared between jobs
  and persists.
- Blender 5.2 changed parts of its Python API. Do not trust memory: when a call fails,
  probe the API on the farm (`dir()` of the thing, written to `$OUT/probe.txt`).

## The sandbox on this Mac

Bash runs in a sandbox that blocks writes to `.git` and the network to GitHub and the
farm. Run `git commit`, `git push`, `git fetch`, `gh ...` and `studio/farm/...` with
`dangerouslyDisableSandbox: true`. Everything else (reading, editing, `python3 -m
py_compile file.py`) runs in the sandbox. Shell variables do not survive between Bash
calls: `cd` and `source` at the start of each farm command.

## Pull request and hand-over

- Open a **draft** pull request against `main` as soon as a first version renders
  (`gh pr create --draft --base main --title "..." --body "..."`). Keep the branch in a
  state that builds at every push: the lead may integrate it at any time.
- GitHub Actions runs the repository check on your pull request. Read it with
  `gh pr checks <number>` instead of running `./scripts/check` here.
- Previews: two or three JPEGs under 300 kB each in `studio/previews/<module>/`
  (`sips -s format jpeg -s formatOptions 70 -Z 1600 in.jpg --out out.jpg`).
- Other teams' work lands on `main` while you work. Once or twice, pick it up:
  `git fetch -q origin main && git merge --no-edit origin/main`. If a file you do not own
  conflicts, take main's version.
- Check the clock with `date`. Your instructions give two times: when the first version
  and draft pull request are due, and when to stop. Stop on time with the branch building.
- Your last message goes to the lead only. Keep it under 200 words: the pull request link,
  what works, what is still wrong, triangle counts, and any camera or light change you
  recommend. No preamble.

## The bar

Judge every frame as a photograph of a real place: scale, photographic credibility,
cinema. Be your own harshest critic and fix what reads as CG before you call it done.

## Do not lose work

Commit and push at least every 30 minutes, and always before a long step. A team before you was cut off by a usage limit and lost everything it had not pushed. If you find uncommitted changes in your worktree when you start, they are from that team: read them, keep what is good and carry on.
