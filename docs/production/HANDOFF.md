# Handoff: lead this project from a clean checkout

This file lets any agent take over as lead, whether Astra in Codex, Claude in a cloud session, or someone else, with nothing but this repository, the owner's RunPod key and her decisions. Read [BRIEF.md](BRIEF.md) first. It defines the goal, the order of judgement (Scale, then Photographic credibility, then Cinema) and milestones M0 to M4.

*State as of 21 December 2026, 21:46 CST, the end of the second studio day. The lead updates this file at each merge point.*

## What exists tonight

| Deliverable | Where | State |
| --- | --- | --- |
| The look bible: eight path-traced frames at 3840 x 2160 | [m0/frames](m0/frames/README.md): previews at 1600 px. The 16-bit PNGs are not in git. | Final for M0. Verdicts in [reviews](reviews/2026-12-21-finals.md). |
| The arrival film: two cuts from the colonnaded walk through the great door into the hall, with location sound | Not in git, because it is video. The owner has both files. The code is in [#35](https://github.com/irivelez/immersive-3d/pull/35) and the sound in [#46](https://github.com/irivelez/immersive-3d/pull/46). | The second cut, 19 s, is the one to show: it goes dark at the door and comes up inside it, and its sound can be heard on a laptop (−27 LUFS). A fresh Neon failed both cuts as footage ([review](reviews/2026-12-21-finals.md)). The opening at sea is missing: most of its frames finished on pods that ended themselves while the Mac slept, and no money was left to render them again. |
| The panorama tour: Cycles panoramas you look around in the browser, moving from point to point | Merged in [#36](https://github.com/irivelez/immersive-3d/pull/36). Its How to continue section explains how to build and serve it. | Eight of ten points are good enough to show. P01 and P02 still show the placeholder harbour, and the interiors predate today's air and people: about 1.5 GPU-hours of renders are owed. A private preview: hosting is the owner's decision. |
| The lit hall, called the M1 bay: Cycles light and studio surfaces baked for the whole 162 m hall, walkable in the browser | [#8](https://github.com/irivelez/immersive-3d/pull/8), with sunbeams and air in [#37](https://github.com/irivelez/immersive-3d/pull/37) | In progress (Astra). A fresh reviewer said the reveal could briefly pass for footage, until stepped marble highlights and repeated surfaces gave it away. Its baked files are not in git: see [Baked files of the lit hall](#baked-files-of-the-lit-hall). |

## Where it stands

| Milestone | Done when (BRIEF) | State |
| --- | --- | --- |
| M0 | 6–8 reference frames, a walkable greybox and a scale test | The greybox walk ([#16](https://github.com/irivelez/immersive-3d/pull/16)) and the scale test ([#23](https://github.com/irivelez/immersive-3d/pull/23)) passed. The eight 4K finals are in ([m0/frames](m0/frames/README.md)). Asked whether each could be footage, Neon gave 0 PASS, 4 CLOSE and 4 FAIL, and Astra 1 PASS (S6), 4 CLOSE and 3 FAIL ([review](reviews/2026-12-21-finals.md)). M0's frames exist; footage-grade credibility is the next round's work. |
| M1 | One finished bay in the browser that a fresh Astra and a fresh Claude take for footage, with a matched real photo for each surface | Not passed. [#8](https://github.com/irivelez/immersive-3d/pull/8) bakes Cycles light and studio surfaces into a walkable bay. Against Cycles, the browser frame differs by 4.7–5.7 of 255 on average (S5, bay 15, overhead), and the planned downloads are 51 MB on a phone and 83 MB on a desktop. A fresh reviewer said S5 could briefly pass for footage; stepped marble highlights and repeated surfaces gave it away. [#37](https://github.com/irivelez/immersive-3d/pull/37) adds sunbeams and air at about 10.5 ms a frame on the owner's M2 laptop. Next: flute ends, stone variation and cedar grain, then a new blind review. The first frame needs 25 MB today; [m4/first-frame.md](m4/first-frame.md) plans 4.9 MB on desktop and 1.4 MB on a phone. Reference photos: [m1/surface-photos.md](m1/surface-photos.md). |
| M2 | Arrival from harbour to reveal with no loading pause, recorded as one uncut real-time clip with sound | Not started in the browser. The path-traced film sets the camera path, the timing and the sound that the real-time route has to match. |
| M3 | Every area at the M1 standard, the encounters integrated, crowds and sound | Studio only: people and crowds are merged ([#13](https://github.com/irivelez/immersive-3d/pull/13)); the exedra (researched in [research/exedra.md](research/exedra.md), not built) and the dining hall ([#41](https://github.com/irivelez/immersive-3d/pull/41)) are Blender modules. The three encounters are not in the new build yet. |
| M4 | Performance tiers, a phone build and an offline package measured on physical devices, an owner playtest, and hosting decided with the owner | Tiers, offline packages and the measurement harness are merged ([#40](https://github.com/irivelez/immersive-3d/pull/40)), with the first-frame plan ([#48](https://github.com/irivelez/immersive-3d/pull/48)). The device test and the playtest need the owner's laptop and phone, about an hour ([m4/device-test.md](m4/device-test.md)). Hosting is her decision. |

The hall is 36 m clear, 162 m long, with 19.7 m Ionic columns; the numbers are in [SCALE.md](SCALE.md). It is our interpretation, labelled as such; the evidence is in [reference/Evidence.json](reference/Evidence.json).

## The earlier build

The version made before 20 December, which the owner credits to Astra, is the only complete visit so far. It is a reading room with an 8 m ceiling and a 21 m walk, with free movement, a guided walk, spatial sound, touch and keyboard controls, an illustrated fallback and three encounters: the reader in lapis, the lost catalogue and Eratosthenes' bronze. Open [play/Alejandria.html](../../play/Alejandria.html) offline, or serve `apps/web/index.html`. Its page and its 70 tests are unchanged.

- **Reused by the new build:** `controls.ts`, `navigation.ts` (now a factory, `createNavigation(world)`), the offline packaging in `offline.mjs`, and the evidence records.
- **Not carried over yet:** the three encounters, the guided walk, the spatial sound engine and the illustrated fallback. The brief keeps all of them, so M3 is not done without them.
- **Before you start,** walk through it. No record shows that the lead or the teams of 20 and 21 December did; they worked from its code and documents. [research/codebase-map.md](research/codebase-map.md) says what each module does and what ties it to the old room.

## Baked files of the lit hall

[#8](https://github.com/irivelez/immersive-3d/pull/8) calls its work a bay, but its bake covers the whole hall in six sections, from 0 to 162 m. The baked files are not in git.

- **The only complete copy** is on the owner's Mac, in `.scratch/astra-bake/studio/out/m1-local/`: 26 files, 82 MB. On 22 December each one matched the checksum in its `bay.json`. Keep it: baking the hall again needs GPU money. `studio/out/web-bay/` beside it holds the built page with the same files.
- **To serve it from source,** set `BAY_ASSETS` to that folder and use `apps/web/vite.bay.config.mjs` on `web/bake-pipeline`.
- **What it lacks:** the 30 reading-set objects of the later bake `astra-140226-17572`. Only that bake's manifest was kept.
- **`.scratch/astra-bake` is no longer a git checkout.** The lead's clean-up on 22 December removed its git data. Its files match `web/bake-pipeline` at fcbd88a, so no work was lost. Make a new worktree to continue that branch.

## What to do next, in order of value

*This is the previous lead's list, for background only. On 22 December the owner said she will give Astra its goal herself, so take the goal from her.*

1. **M1: make the bay pass as footage.** Fix #8's check (see the table below), merge [#37](https://github.com/irivelez/immersive-3d/pull/37) into `web/bake-pipeline`, build the cut-down first-frame pages from [m4/first-frame.md](m4/first-frame.md), and run the blind footage test with a fresh Astra and a fresh Claude. Astra leads this in #8.
2. **Fix what the reviewers named in the finals** (below), cheapest first: exposure and white balance trims in `studio/shots/shots.json`, then materials, then geometry. Re-render at review quality and judge again.
3. **M2: the route in the browser.** Bake and export the approach and the harbour as #8 does the bay, a distance layer for the Pharos and the city, streaming between zones, the sound loops of #46, and an uncut capture on a real GPU.
4. **M3: the other spaces.** Land the exedra and the dining hall, add reading rooms, and move the three encounters (the reader in lapis, the catalogue and Eratosthenes' bronze) into the new build.
5. **M4 with the owner:** the device test, the playtest and her hosting decision.
6. **GPU money.** The $9 the owner authorized is spent: see [BUDGET.md](BUDGET.md). Baking the whole route needs more credit, and only she can approve it.

## Open pull requests

Every PR body ends with a **How to continue** section. File ownership is in [briefs/studio-rules.md](briefs/studio-rules.md).

| PR | Work | Next step |
| --- | --- | --- |
| [#8](https://github.com/irivelez/immersive-3d/pull/8) `web/bake-pipeline` | M1 bay: baked light, materials, captures (Astra) | Its check fails: [#32](https://github.com/irivelez/immersive-3d/pull/32) changed S5 on main to a 20 mm camera tilted up with no sensor shift, and `tests/bay-camera.spec.ts` reads S5's `shift_y`. First decide whether the bay's comparison follows the new S5, as the 4K final does, or keeps its own level, shifted camera in `studio/bake/`. Then merge main (268 commits behind, no textual conflicts), merge #37 and run the footage test |
| [#37](https://github.com/irivelez/immersive-3d/pull/37) `web/bay-shafts` into #8 | Sunbeams and air at half resolution with temporal accumulation | Review and merge into #8 |
| [#35](https://github.com/irivelez/immersive-3d/pull/35) `studio/film` | The arrival film: camera path, chunked rendering on the farm, assembly | Plan the camera again before rendering: climb the steps, take the dark inside the door's thickness, keep people at least 10 m away and moving, and tilt up in the hall. Then merge main, render all 696 frames (the sea comes back and both door leaves open; about $1 on two A40s), and mix the sound to the picture |
| [#41](https://github.com/irivelez/immersive-3d/pull/41) `studio/syssition` | The scholars' dining hall (S10), an M3 space | Fix its light, land 706de79 from `studio/approach` (the west door), render at review quality |

## Still wrong, by area

These are the teams' own notes, in their words where possible, plus the reviewers' on the finals.

- **Hall shell:** the far window may still clip; the naiskos is nearly black; `Part.bar` in `kit/masonry.py` builds inside-out boxes.
- **Materials:** the deepest shade under the galleries mottles below 1536 samples; the hall floor in shade reads cool grey and its gloss needs a pass; there is no `mortar` material, so joints use `sand`.
- **People:** cloaks are lumpy; five figures are over 40,000 triangles; the seated figure's legs fold.
- **Harbour:** ships have no shrouds or brails; the colossi are crude; its materials are built at run time and belong in the library.
- **Approach:** the altar has no soot or stains; the cauldron reads as polished copper; the kit's mouldings are knife-edged.
- **Bay in the browser:** no haze in the floor's reflection; the air smears 2–4 px while turning; the phone tier is unmeasured; its haze (0.0045 per metre) and grilles (3 x 4 lights) differ from the studio's (0.0025, 3 x 6).
- **Delivery:** a packaged bay showed no frame within 120 s in headless Chrome on a loaded M2, and the cause was not found; #40's tiers are not yet adopted by the bay or the tour.
- **Sound:** Neon passed the film's mix (the fourth version) on 21 December, after failing the first three for synthetic voices, drum-pad footsteps and a hall that got louder as you entered. The browser loops are built the same way, but the web build does not play them yet, there is no AAC fallback for Safari before 18.4, and the stems do not add up to the film ([#46](https://github.com/irivelez/immersive-3d/pull/46)). Judged with the picture, Neon failed the same mix: surf through the walk, no footsteps or voices, and a muddy hall with no reverb. Make the next mix against the picture: surf about 12 dB down, footsteps on stone, a distant murmur and a reverb bloom at the entry.
- **Film:** both cuts come from frames rendered before both door leaves opened (#45) and before the tiled eaves (#47). The people are frozen mid-stride and the camera glides with no gait. The steps shot ends metres outside the door, so the hidden cut can only fade to black before the threshold, and re-editing did not fix it. Neon also names faceted door studs, sterile ashlar, and a hall lit flat with no haze. The sea (frames 0–143) and the hall's last 0.9 s (675–695) are missing, and the 562 frames that exist are only on the owner's Mac, so render the whole film again from main.
- **The finals, by both reviewers** ([review](reviews/2026-12-21-finals.md)): the people first (stiff, glossy, doll-like), then stone without wear, the harbour's water and ships, S8's clipped sun pools and its framing, S4's black door leaf, and repetition in the rolls, cupboards and gilded rosettes. Neon also saw a roof slab poking out behind S2's pediment.

## How to run things

- **Setup and checks:** `./scripts/setup`, `npm run check` while working, and `./scripts/check` before merging (CI runs the same check in about 1.5 minutes).
- **Blender never runs on a laptop.** Render on the RunPod farm ([studio/README.md](../../studio/README.md#the-farm)). Copy [studio/farm/farm.env.example](../../studio/farm/farm.env.example) somewhere private, set the key and the pods, and source it.
  - Start a pod: `python3 studio/farm/runpod.py up --name NAME --gpu "NVIDIA RTX A5000" --cloud SECURE --minutes 150 --idle 60`. Availability changes by the hour. On the afternoon of 21 December A5000 secure pods returned "no instances", while RTX 4000 Ada, RTX 3090 and A40 secure pods started at once. A community A4500 started but never answered on its proxy: give a pod 20 minutes to answer `/READY`, then terminate it.
  - Render a shot: `studio/farm/try SHOT PRESET -- [--scale 0.5] [--samples N] [--set key=value]`. It pushes your HEAD, so be on a branch.
  - Run any command: `studio/farm/run '<shell line>'`.
  - Results are at `https://<pod>-8000.proxy.runpod.net/<job>/`. **Fetch them as soon as a job ends**: a pod ends itself after `--idle` minutes without a job, and its results go with it.
  - Check spending with `runpod.py balance`. Always end with `runpod.py down <id>`.
- **Presets and times.** `draft` is 640 x 360. `review` is 1920 x 1080 at 384 samples and takes 3–6 minutes on an A5000. `final` is 3840 x 2160: at 512 samples it took about 6 minutes on an RTX 3090 and 9.5 on an A40 (S6, S5). The deepest shade is clean only at about 1536 samples. Shots are listed in [studio/shots/shots.json](../../studio/shots/shots.json).
- **Reviews.** `scripts/ask-astra "question" images…` gets a fresh read-only Astra. Neon (Gemini through the `agy` CLI) is logged in only on the owner's Mac: `agy --print "<question>" --model gemini-4-neon-high --mode auto --output-format text`, run in a folder that holds the images. Neon also watches video with its sound: give it an MP4 of about 8 MB. Record verdicts in [reviews/](reviews/).

## Running without the owner's Mac

Apart from the baked hall files, nothing in the build needs her Mac:
- The code, decisions, briefs and reviews are on GitHub.
- The GPUs are on RunPod.
- A cloud lead needs only `RUNPOD_API_KEY` in its environment. Her cloud environment `3d-video` holds a RunPod key. Keys are revoked after each run, so check it with `runpod.py balance` first.

Four things are lost without her Mac:
- **The baked hall files:** the only complete copy is on the Mac ([details](#baked-files-of-the-lit-hall)). A cloud task cannot show the lit hall without them unless the hall is baked again, which costs GPU money.
- **Neon:** its Gemini login lives on the Mac. A Gemini key in a cloud environment would be a new key and needs her approval.
- **Device tests:** M4 is measured on her own laptop and phone.
- **This session's local agents:** they are not lost work, because each one leaves its work in a PR.

To hand the lead to Astra in Codex's cloud, where work continues while the owner's computer sleeps ([Codex Cloud](https://learn.chatgpt.com/docs/cloud)):

1. In Codex, choose **Work in > Cloud**, then **Create environment** for `irivelez/immersive-3d`, connecting GitHub if asked. Select **Get started**, check the setup, then **Publish**.
2. Under the environment's **Network access**, allow unrestricted internet access. The lead needs GitHub, npm, `api.runpod.io` and each pod at `<pod>-8000.proxy.runpod.net`, and an allowlist needs its own entry for every subdomain ([cloud environments](https://learn.chatgpt.com/codex/environments/cloud-environments)).
3. To render, save a new RunPod key in the environment as `RUNPOD_API_KEY`. An HTTP secret keeps the raw key out of the task and should be enough, because `runpod.py` sends the key only in the `Authorization` header to `api.runpod.io`, never to a pod; this is untested. An environment variable also works, and the task can then read the key.
4. Give it your goal. This is the previous lead's draft, if you want one to start from:

> You are now the lead of irivelez/immersive-3d. Read docs/production/HANDOFF.md, docs/production/BRIEF.md and the "How to continue" section of every open pull request. Drive M1 to M4, running independent work in parallel. Use one branch and one draft PR per change. Render only on the RunPod farm, with RUNPOD_API_KEY from your environment. Stay within docs/production/BUDGET.md and ask the owner before spending more. Never publish or deploy: hosting is her decision. Update HANDOFF.md at each merge point. Report to her with the result first, a link and proof.

Codex's documentation describes the owner opening each pull request after reviewing the work, and does not say that a cloud task can open one itself. A GitHub token in the environment would let the lead open them; that is a new key, so it is the owner's decision.

## The lead's loop

1. Fix merge points: the lead merges green PRs at set times, and teams merge main into their branches at least hourly.
2. After each merge, render the affected shots. Get a fresh Astra and, where available, a fresh Neon to judge them. Send each note to the team that owns the file.
3. Judge in the brief's order. A passing check or a prettier render earns nothing on its own.
4. Record decisions in the PR that makes them, verdicts in [reviews/](reviews/) and spending in [BUDGET.md](BUDGET.md).
5. Report to the owner with the result first, a link and proof. Ask her only about money, keys, publishing or hosting.

## Lessons from 20 and 21 December

- **At a 30 m clear height the hall lost its sun.** The Ionic cornice projects 1.26 m in front of the clerestory, and the eaves shade the wall. The 36 m hall ([#29](https://github.com/irivelez/immersive-3d/pull/29)) brought the shafts back. After any change to the elevation, render S5 and S6 and look for the pools.
- **`$RANDOM` repeats in forked subshells,** so every job once went to the same pod. The example env uses `/dev/urandom`.
- **Exact shot names are required,** for example `S6_looking_up`, not `S6_look_up`.
- **Batch cost fast:** a review frame costs about $0.02, and a 4K final at 512 samples about $0.05–0.10.
- **A lead on one Mac is fragile.** On 20–21 December a lead session stalled for 18 hours overnight. On 21 December the Mac slept with its lid closed three times (14:10–16:28, 17:00–18:41 and 19:15–21:34). Each time every local agent lost its connection, the pods finished their jobs and then ended themselves when idle, and results that had not been fetched were lost: film chunks, two 4K finals that had to be rendered again, and the tour's re-renders. A large share of the day's GPU money went to pods idling or to results that were never fetched; it was not measured exactly. Keeping the Mac awake does not hold with the lid closed. Prefer a cloud lead for unattended runs, and fetch results as soon as they finish.
- **A panorama has no focal length.** Modules that cull by the camera's frustum must ask the shot's camera spec, not the Blender camera, which modules build before ([#49](https://github.com/irivelez/immersive-3d/pull/49)).
- **One lead merging green PRs at fixed times works.** Twenty-six PRs merged on 21 December before this handoff, and main's checks never failed.
