# Look bible

These are the eight reference frames that milestone M0 asks for. Blender Cycles renders them from the studio scene on the GPU farm. They set the target the browser build has to match.

**Version 2, 21 December 2026, at review quality.** Each frame was rendered at 1920 x 1080 with up to 384 samples and denoised, and is shown here at 1600 px.
- S2 to S8 come from `studio/cameras` ([#32](https://github.com/irivelez/immersive-3d/pull/32)) at ecebede. That is `main` with #38 (the noise threshold scaled by the exposure) and the v2 cameras, air, exposure and skies.
- S1 is the harbour team's review frame from [#15](https://github.com/irivelez/immersive-3d/pull/15) at 13:38, still under the physical sky. Merged with #32 it gets the photographed sky. A test of the two together is described under S1 below.
- There are no people yet ([#13](https://github.com/irivelez/immersive-3d/pull/13)), and no door leaves ([#27](https://github.com/irivelez/immersive-3d/pull/27)).
- The hall frames were rendered with a 0.22° sun, which prints the clerestory grille sharply in the pools. The lead kept the true 0.53° sun ([#39](https://github.com/irivelez/immersive-3d/pull/39)), so in the finals the grille prints softer than shown here.

Version 1 is in the git history at b653766. The 4K finals will replace these frames.

![The eight frames of version 2](contact-v2.jpg)

## Verdicts and what changed

The verdicts are those on version 1. Version 2 has not been reviewed yet.

| Shot | v1 (Neon / Astra) | What version 2 changes | Still open, and who has it |
| --- | --- | --- | --- |
| [S1 Arrival by sea](S1_sea_arrival.jpg) | FAIL / FAIL | Harbour (#15) has moved the camera to a deck 3.5 m above the sea: 50 mm, f/4, sun disc in frame, the tower turned and weathered. Look adds a photographed sky, tested in a merge with #15 but not in this frame. | The sea, the Pharos's scale, the rigging and the royal quarter are harbour's v1 notes, in progress in #15. Before 16:00 #15 adds working ships and the enclosure's curtain walls. |
| [S2 The forecourt](S2_forecourt.jpg) | FAIL / CLOSE | The camera moves 7 m right and 4 m forward, so the porch fills half the frame. The pediment clears the top, the doorway shows between the columns, and much less sky is in frame. A photographed sky of thin cirrus replaces the bare gradient. | Wear on the paving, plinths and mouldings (materials #24, approach #27). The door leaves (approach #27). |
| [S3 The colonnaded walk](S3_walk.jpg) | FAIL / CLOSE | The camera moves 0.75 m left, to 0.45 m off the axis. The lens goes from 35 to 28 mm. Photographed sky. As in v1, the camera stands 1.6 m above the paving: 1.62 m measured. | The paving bevel and mortar joints (approach #27). Varied Doric drums (orders #34). |
| [S4 The threshold](S4_threshold.jpg) | CLOSE / CLOSE | The camera moves 0.8 m left, so the open right leaf will show at a raking angle. +0.5 stop, so the interior reads through the door. Thinner hall air. | The door leaves and sill arrive with #27. The far window's recess (shell #28). |
| [S5 The reveal](S5_reveal.jpg) | CLOSE / CLOSE | 20 mm, tilted up 7° at eye height, so more capitals and ceiling are in frame. The hall air is thinned from 0.0045 to 0.0025 per metre, with anisotropy 0.6. −0.5 stop and AgX Base Contrast: the brightest pixel is now 244 of 255, where v1 had 0.02% of pixels at 250 or above. | Darken the cedar (materials #24). The floor in shade reads cool. |
| [S6 Looking up](S6_looking_up.jpg) | CLOSE / PASS | The milky veil is gone and the glow drops from 0.035 to 0.02. The metered exposure holds the v1 brightness. | Without the veil, the aisle shadows go to black: 11% of pixels below 16, against 3% in v1. Vary the coffers (shell #28). |
| [S7 The stacks](S7_stacks.jpg) | FAIL / FAIL | The black blotching is gone: #38 scales the noise threshold by the exposure. Thinner air. | Relief, tags and sleeves on the rolls, and weight in the furniture (props #33). |
| [S8 The reading floor](S8_reading_floor.jpg) | FAIL / FAIL | From the upper gallery at bay 10, through the gap between two nave columns, onto the table at (5.55, 62.1): 28 mm, −0.8 stop. No column splits the frame. | The rail is out of frame, a trade-off for the gap. The near shafts show the #20 marble's speckle, which materials #24 replaces. The table is small in the frame. |

## Settings

All hall shots (S4 to S8) use:
- haze 0.0025 per metre, anisotropy 0.6
- white balance 8200 K
- the sun "hall" (62° up)
- AgX Medium High Contrast unless noted

Exposure is metered, and the bias is added to the metered value.

| Shot | Camera (hall frame, metres) | Lens | Exposure | Sky and air |
| --- | --- | --- | --- | --- |
| S1 | Harbour's deck camera | 50 mm, f/4 | metered, −5.2 EV | Sun "arrival", 6° up, its disc seen. Photographed sky from #32. |
| S2 | [−7.0, −62.0, −0.821] looking at [−1.05, −12.0, −0.821], shift 0.225 | 24 mm | metered, −3.52 EV | Sun "forecourt", 22° up. rocky_ridge_puresky. Site haze 0.0002. |
| S3 | [0.45, −190.0, −0.83] looking at [−0.3, −60.0, 3.5] | 28 mm | metered, −3.02 EV | Sun "walk", 14° up. rocky_ridge_puresky. Site haze 0.0002. |
| S4 | [0.6, −21.1, 0.55] looking at [0.0, −2.4, 0.55], shift 0.2 | 20 mm | bias −0.5, −2.87 EV | Hall air |
| S5 | [1.4, 4.0, 1.6] looking at [1.4, 95.0, 12.77] | 20 mm | bias −1.9, −0.80 EV | Hall air, AgX Base Contrast |
| S6 | [4.5, 56.0, 1.6] looking at [−6.0, 72.0, 22.0] | 18 mm | bias −0.65, +1.20 EV | Hall air, glow 0.02 |
| S7 | [11.2, 66.0, 1.6] looking at [15.8, 84.0, 3.2] | 40 mm, f/4 | metered, +4.90 EV | Hall air |
| S8 | [−14.6, 54.0, 15.8] looking at [5.55, 62.1, 0.74] | 28 mm | bias −0.8, +2.82 EV | Hall air |

Every exterior camera stands 1.6 m above the ground under it: the forecourt, the walk's paving or the tread of the steps. The ground outside is 2.4 m below the hall floor.

The photographed sky is a CC0 Poly Haven HDRI, recorded in `studio/assets/manifest.json`. Only camera and reflection rays see it; the physical sky and the sun still light the scene. It is turned until its own sun stands at our sun's azimuth, and scaled to the physical sky's brightness between 10° and 60° up. Its own sun is clamped out, and it fades into the physical sky near the horizon. The code is `studio/alexandria/look/sky.py`.

## Reproduce a frame

On a farm pod (see [studio/README.md](../../../../studio/README.md#the-farm)):

```bash
studio/farm/try S5_reveal review
```
