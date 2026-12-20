# Continue Alejandría

Work from [alejandria/agent-handoff](https://github.com/irivelez/immersive-3d/tree/alejandria/agent-handoff). The default branch may have only the original environment setup. Preserve local changes. Read the current user request, [agent guidance](AGENTS.md) and [README](README.md) first.

For a new checkout, start in a directory that does not already contain `immersive-3d`.

```sh
git clone --single-branch --branch alejandria/agent-handoff https://github.com/irivelez/immersive-3d.git
cd immersive-3d
```

## What to open

- Open the [current standalone player](play/Alejandria.html) locally without installing anything. The [Web folder](play/Web) contains the equivalent static files and notices. These are snapshots. Rebuild from source to see later edits.
- The [handoff checkpoint](https://github.com/irivelez/immersive-3d/commit/821cc98bc392b65f39f7d3fd8706e250184ca42a) preserved all 171 files in the [Helios source snapshot](https://github.com/irivelez/immersive-3d/commit/be3afc785414e2197535dd77a6cc34a75c6b8592) byte for byte. The rebuilt offline player matched the original release SHA-256 `6f7a45a86cf414d49faa15ce088b796cb96a2e45c6c5705b4ffca2dd9fa27676`. Verify the archived versions with `(cd play && sha256sum -c SHA256SUMS)` and `(cd docs/production && sha256sum -c SHA256SUMS)` on Linux.
- Change the application in [apps/web](apps/web). Test the exact checked-out revision. The [earlier offline players and videos](studies/README.md) are preserved comparisons.
- The [production direction](docs/production/autonomous-production.md) describes the full art pass. Use it when asked to build. For a review or a question, stay within that request.
- The [navigation brief](docs/production/DIRECTION.md), [technical contract](docs/production/CONTRACT.md), [acceptance scenes](docs/production/ACCEPTANCE.md), [historical evidence](docs/production/reference/Evidence.json), [cinematography notes](docs/production/cinematography.md) and [session notes](docs/production/session-notes.md) explain earlier decisions. Some figures and timings refer to earlier versions. Check current source before applying them.
- Personal references, credentials, third-party footage, private chats, generated caches and duplicated archives are excluded. Keep them out of the repository. Preserve the in-app third-party notices. No automatic publication or deployment is part of this handoff.

## Use the existing toolchain

From a clean clone, select the branch above, use the Node version in [.node-version](.node-version) and check tool availability. In a workspace with dependencies and Playwright browsers already provisioned, run these from the root.

```sh
git status --short --branch
git rev-parse HEAD
npm run check
npm run offline --workspace @immersive-3d/web
npm run dev --workspace @immersive-3d/web
```

The generated offline file is `apps/web/dist/Alejandria.html`. The last command runs the local development server. The setup and full CI wrapper install dependencies. Do not run either in an environment restricted to existing software. The demo and its catalogue are self-contained.

The production kit is in [docs/production](docs/production). Its `baseline/Web` is an earlier comparison build. Run the following checks individually with the development server stopped. The first checks the rebuilt app and evidence. The second tests the archived Web and offline copies together.

```sh
export KIT="$PWD/docs/production"
node scripts/review/integrity.mjs . apps/web/dist "$KIT"
node scripts/challenge/run.mjs --web play/Web --offline play/Alejandria.html
```

At handoff, all 70 project tests and the integrity check passed. In the [packaged-player checks](scripts/challenge/README.md), 21 of 23 passed under the standard six-second action timeout. Two actions timed out twice in software-rendered Chromium after simulated graphics loss. These were reopening the catalogue (`loss-compare`) and taking over the tour (`loss-tour`). Both passed with only the action timeout increased to 30 seconds in a temporary runner. The checked-in timeout remains six seconds. Retest on target hardware before drawing conclusions about recovery speed.

To regenerate the desk view named in the production brief, run the following in a prepared checkout. The resulting `desktop-sea/debate.png` uses a stepped simulation clock. Assess motion and performance separately at normal speed.

```sh
RUN="$(mktemp -d)"
node scripts/review/presence.mjs play/Alejandria.html "$RUN/desktop-sea" desktop sea
printf '%s\n' "$RUN/desktop-sea/debate.png"
```

The links in `scripts/sound/listen.md` belong to a generated listening study. With the same `KIT` and `RUN`, use `node scripts/sound/study.mjs "$KIT" "$RUN/Sound"` to create it in a new output directory.

## First review

Take control at the doorway. Stop and listen for the reader’s sandals. Step sideways until the two scholars separate from the background. Walk to the seated man’s profile, watch the exchange through a full gesture and reverse direction. Judge the faces, cloth and visible contact against real people in open shade. Capture the first specific break in believability. Record browser, hardware, input, viewport, actual drawing buffer, viewpoint, time and commit. Separate physical device tests from software rendering.

Before expanding a fix, replay it at normal speed from another angle. Test the guide takeover, both encounters in either order, catalogue return, measurement, accessibility and sound. Distinguish what you observed from what a test asserts. Known risks include facial anatomy, rigid garments, hand contact and resolution changes while turning.

## Asking Codex for a second opinion

An agent with approved terminal access can use [scripts/ask-astra](scripts/ask-astra). It starts a **fresh read-only Codex CLI session** in this checkout. It has no prior chat history. It requires an already installed and authenticated Codex CLI, model entitlement and working connectivity on the calling machine. CLI requests may consume that account’s usage. GitHub does not supply authentication, computer control or model access.

To generate a portable request without contacting a service, run the following.

```sh
scripts/ask-astra --print "Where does the nearest scholar's motion first lose credibility? What test would isolate it?"
```

An authorized browser operator can paste the result into a Codex session that has the matching checkout, then attach approved game captures. If there are local changes, share an approved patch or captures of them separately. The commit link alone only shows committed files. Include a short live clip when asking about movement. Return the critique to the implementing agent as observations and tests. Never copy login tokens, private source imagery or the full chat.

To query an already configured Codex CLI directly, use the following example with an archived render.

```sh
scripts/ask-astra "Which physical cues read least convincingly in this game capture?" docs/production/reference/wide.jpg
```

The default requested model is `gpt-6.3-astra`. Use `ALEJANDRIA_REVIEW_MODEL` only to select a model available and authorized in that environment. The script does not silently substitute another model. If the request fails, use `--print`. Review any suggestion against the running application before implementing it.

At handoff, portable prompt generation worked. A live request failed at Codex authentication in the originating workspace. A live review and access to the requested model remain unverified.

For multi-reviewer tests, [open the local A/B viewer](studies/blind-review.html) or run `python3 scripts/blind_review.py --help`. The latter prepares separate reviewer folders and tallies preferences. Keep trials and the answer key outside Git. A preference vote alone cannot establish photorealism.
