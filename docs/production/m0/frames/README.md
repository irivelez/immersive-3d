# Look bible

These are the eight reference frames that milestone M0 asks for. Blender Cycles renders them from the studio scene on the GPU farm. They set the target the browser build has to match.

**The 4K finals, 21 December 2026.** Each frame was rendered at 3840 x 2160 with the final preset, denoised and saved as a 16-bit PNG. It is shown here at 1600 px.
- They come from `main` after the day's merges: the v2 look (#32), people (#13, #42), the great door with both leaves open (#27, #45), materials (#24, #44), the hall shell (#28), the orders (#34), props (#33), the harbour and the Pharos (#15, #43) and the stoa eaves (#47).
- The PNGs are not in git, because each is 30 to 40 MB. The table gives the commit and the samples to render any of them again (see [Reproduce a frame](#reproduce-a-frame)).
- Version 2, the review set at 1920 x 1080, is in the git history at d60836c. Version 1 is at b653766.

![The eight 4K finals](contact-final.jpg)

## The finals

| Shot | Commit | Samples | Exposure | Render | GPU |
| --- | --- | --- | --- | --- | --- |
| [S1 Arrival by sea](S1_sea_arrival.jpg) | d60836c | 512 | −5.18 EV | 746 s | A40 |
| [S2 The forecourt](S2_forecourt.jpg) | d60836c | 512 | −3.66 EV | 370 s | A40 |
| [S3 The colonnaded walk](S3_walk.jpg) | d60836c | 512 | −3.11 EV | 594 s | A40 |
| [S4 The threshold](S4_threshold.jpg) | d60836c | 512 | −2.99 EV | 510 s | A40 |
| [S5 The reveal](S5_reveal.jpg) | 3aae06e | 512 | −1.08 EV | 433 s | A40 |
| [S6 Looking up](S6_looking_up.jpg) | 3aae06e | 512 | +1.05 EV | 328 s | RTX 3090 |
| [S7 The stacks](S7_stacks.jpg) | d60836c | 1024 | +4.88 EV | 1307 s | A40 |
| [S8 The reading floor](S8_reading_floor.jpg) | 9953a31 | 1024 | +2.70 EV | 673 s | RTX 3090 |

- **Samples** is the most any pixel gets. Adaptive sampling stops a pixel sooner once its noise falls below 0.008 × min(1, 2^−exposure). So the shots that are brightened most, S7 and S8, sample longest.
- **Render** is Blender's render time. Building the scene adds 1 to 3 minutes before it.
- S1 to S4 and S7 each shared an A40 with a film chunk, so their times are longer than the GPU alone would need.
- The final preset allows 1536 samples; these finals used 512 or 1024 to fit the farm time. ax-materials found that deep shade still shows faint grey speckle up to 768 samples and is clean at 1536. Re-renders of S5, S6 and S8 at 1536 were planned but dropped: the Mac slept, the pods ended, and the farm budget was spent.
- S5, S6 and S8 come from earlier commits than the rest. Nothing merged since then changes what their cameras see. The later changes touch the approach, the harbour, the approach paving's recipe, and the people code that only panoramas use.

## Verdicts

Neon and Astra judged the eight 1600 px previews at 21:37. Each reviewer was fresh and was asked the same question. The full review is in [docs/production/reviews/2026-12-21-finals.md](../../reviews/2026-12-21-finals.md).

| Shot | v1 (Neon / Astra) | Finals (Neon / Astra) |
| --- | --- | --- |
| S1 Arrival by sea | FAIL / FAIL | FAIL / FAIL |
| S2 The forecourt | FAIL / CLOSE | FAIL / CLOSE |
| S3 The colonnaded walk | FAIL / CLOSE | CLOSE / CLOSE |
| S4 The threshold | CLOSE / CLOSE | CLOSE / CLOSE |
| S5 The reveal | CLOSE / CLOSE | CLOSE / CLOSE |
| S6 Looking up | CLOSE / PASS | CLOSE / PASS |
| S7 The stacks | FAIL / FAIL | FAIL / FAIL |
| S8 The reading floor | FAIL / FAIL | FAIL / FAIL |

Where the two reviewers agree, most important first:
1. The people are the first giveaway in S2, S3, S7 and S8. They look stiff, glossy and doll-like, and their feet barely meet the floor.
2. The stone shows no wear or variation.
3. The harbour needs real water, wakes, bellied sails and rigging.
4. S8's sun pools clip: bring it down 0.8 to 1.2 stops. Its columns fill about half the frame: move the camera along the gallery and use a 35 to 40 mm lens.
5. Repetition shows in the rolls, the cupboards and the rosettes.

They also noted:
- S4's left leaf is crushed to black: lift it about 0.8 stop.
- Neon saw a roof slab poking out behind S2's pediment.
- S5 needs more height: tilt the camera up 6 to 8°.

The lead approved S1, S4, S5, S6 and S8 as rendered.

### Notes for the next round

Astra reviewed S5, S6 and S8 at 1600 px at 17:02. These notes are recorded here but not applied: the finals render `studio/shots/shots.json` as it stands on `main`. For S8's exposure and camera, the finals review above is newer and goes further, so follow that.

| Shot | Change | Why | Worst tell |
| --- | --- | --- | --- |
| S5 | +0.45 stop. Tilt up from 7° to 9°. | The figures and galleries on the left are lost in shadow. Trade some empty floor for height. | The far window reads as a glowing pixel grid pasted onto the end wall. |
| S6 | Haze 0.0021 per metre, white balance 7800 K. Keep the camera. | The milky beam swamps the clerestory and makes the marble look dusty. | The identical gilt rosettes look stamped. |
| S8 | −0.4 stop. Move the camera 0.6 m toward the opening, keeping the central table in frame. | The near columns take too much of the frame. The sun patches read as white cut-outs: in the patch right of the table, 82% of the sampled pixels are at 250 or above. | The stiff scholars at the central table make the hall look like a model. |

Retest each change against the current frame at the same size. S5 should show both figures on the left, S6 should show more of the window mullions, and S8 should show paving inside the sun patches. Reject any change that fails its test.

## Still wrong

Besides the reviewers' points above:
- S5: the floor in shade reads cool grey. The floor's gloss is left to the next round: no material changes went into the finals.
- S6: the deepest aisle shade goes nearly black. At 1:1 and 2.5 times the brightness it shows a faint mottle at 512 samples.
- S7: at 1:1 and twice the brightness, the hazy ceiling joists show a mild mottle.
- S5, S6 and S8 were not re-rendered at 1536 samples, the level found clean in deep shade.
- The hall frames use the true 0.53° sun, so the clerestory grille prints softly in the sun pools.

## Settings

All hall shots (S4 to S8) use:
- haze 0.0025 per metre, anisotropy 0.6
- white balance 8200 K
- the sun "hall" (62° up)
- AgX Medium High Contrast unless noted

Exposure is metered, and the bias is added to the metered value. The exposures below are the finals'.

| Shot | Camera (hall frame, metres) | Lens | Exposure | Sky and air |
| --- | --- | --- | --- | --- |
| S1 | [975.3, −1896.9, −1.2] looking at [483.5, −1744.6, −1.2], shift 0.0844 | 50 mm, f/4 | metered, −5.18 EV | Sun "arrival", 6° up, its disc seen. rocky_ridge_puresky. Sea haze 0.00035. |
| S2 | [−7.0, −62.0, −0.821] looking at [−1.05, −12.0, −0.821], shift 0.225 | 24 mm | metered, −3.66 EV | Sun "forecourt", 22° up. rocky_ridge_puresky. Site haze 0.0002. |
| S3 | [0.45, −190.0, −0.83] looking at [−0.3, −60.0, 3.5] | 28 mm | metered, −3.11 EV | Sun "walk", 14° up. rocky_ridge_puresky. Site haze 0.0002. |
| S4 | [0.6, −21.1, 0.55] looking at [0.0, −2.4, 0.55], shift 0.2 | 20 mm | bias −0.5, −2.99 EV | Hall air |
| S5 | [1.4, 4.0, 1.6] looking at [1.4, 95.0, 12.77] | 20 mm | bias −1.9, −1.08 EV | Hall air, AgX Base Contrast |
| S6 | [4.5, 56.0, 1.6] looking at [−6.0, 72.0, 22.0] | 18 mm | bias −0.65, +1.05 EV | Hall air, glow 0.02 |
| S7 | [11.2, 66.0, 1.6] looking at [15.8, 84.0, 3.2] | 40 mm, f/4 | metered, +4.88 EV | Hall air |
| S8 | [−14.6, 54.0, 15.8] looking at [5.55, 62.1, 0.74] | 28 mm | bias −0.8, +2.70 EV | Hall air |

S1's camera stands on a ship's deck 3.5 m above the sea. Every other exterior camera stands 1.6 m above the ground under it: the forecourt, the walk's paving or the tread of the steps. The ground outside is 2.4 m below the hall floor.

The photographed sky is a CC0 Poly Haven HDRI, recorded in `studio/assets/manifest.json`. Only camera and reflection rays see it; the physical sky and the sun still light the scene. It is turned until its own sun stands at our sun's azimuth, and scaled to the physical sky's brightness between 10° and 60° up. Its own sun is clamped out, and it fades into the physical sky near the horizon. The finals load its 16k version. The code is `studio/alexandria/look/sky.py`.

## Reproduce a frame

Pick a pod (see [studio/README.md](../../../../studio/README.md#the-farm)). Then check out the commit from the table on a branch, because `try` pushes the current branch for the pod to fetch:

```bash
git switch -c finals-s7 d60836c
FARM_POD=<pod id> FARM_TIMEOUT=6000 studio/farm/try S7_stacks final -- --samples 1024
```

The 16-bit PNG lands in `studio/out/farm/`. These finals took 6 to 24 minutes each, and longer when a GPU was shared.
