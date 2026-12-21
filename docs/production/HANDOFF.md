# Handoff: lead this project from a clean checkout

This file lets any agent take over as lead, whether Astra in Codex, Claude in a cloud session, or someone else, with nothing but this repository, the owner's RunPod key and her decisions. Read [BRIEF.md](BRIEF.md) first. It defines the goal, the order of judgement (Scale, then Photographic credibility, then Cinema) and milestones M0 to M4.

*State as of 21 December 2026, 13:00 CST. The lead updates this file at each merge point.*

## Where it stands

| Milestone | Done when (BRIEF) | State |
| --- | --- | --- |
| M0 | 6–8 reference frames, a walkable greybox and a scale test | Greybox walk merged ([#16](https://github.com/irivelez/immersive-3d/pull/16)). Scale test passed with a fresh reviewer ([#23](https://github.com/irivelez/immersive-3d/pull/23)). [Look bible v1](m0/frames/README.md) committed and judged: Astra gave 1 PASS, 4 CLOSE and 3 FAIL; Neon gave 3 CLOSE and 5 FAIL. Version 2 and the 4K finals are in progress (ax-look). |
| M1 | One finished bay in the browser that a fresh Astra and a fresh Claude take for footage, with a matched real photo for each surface | Astra's [#8](https://github.com/irivelez/immersive-3d/pull/8) brings Cycles-baked light and studio surfaces into a walkable WebGL bay. The 36 m export and captures are running. It does not pass yet. Reference photos are in [#30](https://github.com/irivelez/immersive-3d/pull/30). |
| M2 | Arrival from harbour to reveal with no loading pause, recorded as one uncut real-time clip with sound | Not started in the browser. A path-traced arrival film, which previews the camera work, is in progress (ax-film), along with location sound (ax-sound). |
| M3 | Every area at the M1 standard, the encounters integrated, crowds and sound | The exedra and the dining hall (ax-exedra, ax-syssition) and crowds (ax-figures) were started today as Blender modules. |
| M4 | Performance tiers, a phone build and an offline package measured on physical devices, an owner playtest, and hosting decided with the owner | Tiers, the offline package and the measurement harness are in preparation (ax-delivery). The device test and the playtest need the owner's laptop and phone (about an hour). Hosting is her decision. |

The hall is 36 m clear, 162 m long, with 19.7 m Ionic columns; the numbers are in [SCALE.md](SCALE.md). It is our interpretation, labelled as such; the evidence is in [reference/Evidence.json](reference/Evidence.json).

## What is missing

1. **A browser build that looks like footage (M1).** This is the main risk. Cycles needs about five minutes per frame on a server GPU, while the browser must draw the hall 60 times a second on a laptop and 30 on a phone. The gap is closed by baking light into textures, compressing, streaming and a real-time look: tone mapping, shafts and air. That is #8's pipeline, and it is not proven yet.
2. **The reference look (M0 v2).** The fixes both reviewers asked for: thinner haze and controlled sun pools, the black blotching in S7 and S8, wear on stone, timber and papyrus, a real sea and skyline, people at a distance, and S5 and S8 framed for height and floor.
3. **The route in the browser (M2).** Bake and export the approach and the harbour, a distance layer for the Pharos and the city (matte panoramas or LODs), streaming between zones, sound in the new build, and an uncut capture on a real GPU.
4. **The other spaces (M3).** The exedra, the dining hall, reading rooms, crowds, and moving the three encounters (the reader in lapis, the catalogue and Eratosthenes' bronze) into the new build.
5. **Delivery (M4).** Measurements on physical devices, the owner's playtest and her hosting decision.
6. **GPU money.** RunPod is prepaid. See [BUDGET.md](BUDGET.md): about $8 was left at noon on 21 December, enough for today's renders but not for baking the whole route.

## Who is working on what (21 December)

Each team has one branch and one draft PR. Every PR body ends with a **How to continue** section. File ownership is listed in [briefs/studio-rules.md](briefs/studio-rules.md), and each team's original brief is in [briefs/](briefs/README.md).

| PR or branch | Team | Work | Next step |
| --- | --- | --- | --- |
| [#8](https://github.com/irivelez/immersive-3d/pull/8) `web/bake-pipeline` | Astra (Codex, through the [bridge](../../tools/agents/README.md)) | M1 bay: baked light, materials, captures | Pass the footage test, then extend to the route |
| `web/bay-shafts` (PR into `web/bake-pipeline`) | ax-shafts | Real-time sun shafts and air for the bay | Review with Astra and merge into #8 |
| [#13](https://github.com/irivelez/immersive-3d/pull/13) `studio/figures` | ax-figures | People at a distance, then crowds | Merge when green |
| [#15](https://github.com/irivelez/immersive-3d/pull/15) `studio/harbour` | ax-harbour | Harbour, sea, Pharos (S1) | Merge when green |
| [#24](https://github.com/irivelez/immersive-3d/pull/24) `studio/materials` | ax-materials | Materials, blotching diagnosis | Merge when green |
| [#27](https://github.com/irivelez/immersive-3d/pull/27) `studio/approach` | ax-approach | Walk, forecourt, porch, door leaves | Merge when green |
| [#28](https://github.com/irivelez/immersive-3d/pull/28) `studio/shell` | ax-shell | Hall shell, coffers, far window, gallery soffits | Merge when green |
| [#30](https://github.com/irivelez/immersive-3d/pull/30) `docs/m1-references` | ax-refs (finished) | Real photos for each M1 surface | Merge |
| `studio/cameras` | ax-look | Cameras, air and exposure for v2; the 4K finals | Merge; deliver the finals |
| `studio/props-2`, `studio/orders-2` | ax-props, ax-orders | Rolls and furniture (S7, S8); angle capitals and Doric variants | Merge when green |
| `studio/film` | ax-film | Path-traced arrival film, v1 | Deliver to the owner; no video in git |
| `web/tour` | ax-tour | Photographic look-around tour of 8–10 points in the browser | Private preview for the owner; hosting is hers |
| `studio/sound` | ax-sound | Location sound for the film and the browser | Merge |
| `studio/exedra`, `studio/syssition` | ax-exedra, ax-syssition | M3 spaces from Strabo 17.1.8 | Merge when green |
| `web/delivery` | ax-delivery | M4 tiers, offline package, measurement, device checklist | Merge when green |

## How to run things

- **Setup and checks:** `./scripts/setup`, `npm run check` while working, and `./scripts/check` before merging (CI runs the same check in about 1.5 minutes).
- **Blender never runs on a laptop.** Render on the RunPod farm ([studio/README.md](../../studio/README.md#the-farm)). Copy [studio/farm/farm.env.example](../../studio/farm/farm.env.example) somewhere private, set the key and the pods, and source it.
  - Start a pod: `python3 studio/farm/runpod.py up --name NAME --gpu "NVIDIA RTX A5000" --cloud SECURE --minutes 300 --idle 40`. On 21 December, multi-GPU and community pods returned "no instances", while single A5000 secure pods ($0.27/h) started at once.
  - Render a shot: `studio/farm/try SHOT PRESET -- [--scale 0.5] [--samples N] [--set key=value]`. It pushes your HEAD, so be on a branch.
  - Run any command: `studio/farm/run '<shell line>'`.
  - Results are at `https://<pod>-8000.proxy.runpod.net/<job>/`.
  - Check spending with `runpod.py balance`. Always end with `runpod.py down <id>`.
- **Presets and times on an A5000.** `draft` is 640 x 360. `review` is 1920 x 1080 at 384 samples and takes 3–6 minutes. `final` is 3840 x 2160 and takes about 30–45 minutes at 1024–1536 samples. Shots are listed in [studio/shots/shots.json](../../studio/shots/shots.json).
- **Reviews.** `scripts/ask-astra "question" images…` gets a fresh read-only Astra. Neon (Gemini through the `agy` CLI) is logged in only on the owner's Mac. Record verdicts in [reviews/](reviews/).

## Running without the owner's Mac

Nothing in the build needs her Mac:
- The code, decisions, briefs and reviews are on GitHub.
- The GPUs are on RunPod.
- A cloud lead needs only `RUNPOD_API_KEY` in its environment, and her Codex and Claude cloud environments have it.

Three things are lost without her Mac:
- **Neon:** its Gemini login lives on the Mac. A Gemini key in a cloud environment would be a new key and needs her approval.
- **Device tests:** M4 is measured on her own laptop and phone.
- **This session's local subagents:** they are not lost work, because each one leaves its work in a PR.

To hand the lead to Astra in Codex, paste this:

> You are now the lead of irivelez/immersive-3d. Read docs/production/HANDOFF.md, docs/production/BRIEF.md and the "How to continue" section of every open pull request. Drive M1 to M4, running independent work in parallel. Use one branch and one draft PR per change. Render only on the RunPod farm, with RUNPOD_API_KEY from your environment. Stay within docs/production/BUDGET.md and ask the owner before spending more. Never publish or deploy: hosting is her decision. Update HANDOFF.md at each merge point. Report to her with the result first, a link and proof.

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
- **Batch cost fast:** a review frame costs about $0.02 on an A5000, and a 4K final about $0.15–0.20.
- **A lead session on one Mac stalled for 18 hours overnight (20–21 December),** losing two renders that were never fetched. Fetch results as soon as they finish. Prefer a cloud lead for unattended runs.
