# Look bible

These are the eight reference frames that milestone M0 asks for. Blender Cycles renders them from the studio scene on the GPU farm, and they set the target the browser build has to match.

**Version 1, 21 December 2026, at review quality.** Each frame was rendered at 1920 x 1080 with 384 samples and denoised, and is shown here at 1600 px.
- S2 to S8 come from `main` at 9fa0e07, with the camera changes on `studio/cameras` at 3927576.
- S1 is a preview from the harbour branch ([#15](https://github.com/irivelez/immersive-3d/pull/15)) at 10fccb1.
- There are no people in the frames yet.

![The eight frames of version 1](contact-v1.jpg)

| Shot | What it shows | Neon | Astra | First fixes, now with the owning teams |
| --- | --- | --- | --- | --- |
| [S1 Arrival by sea](S1_sea_arrival.jpg) | Sunrise, with the Pharos to starboard | FAIL | FAIL | A real wave spectrum with foam. A larger Pharos in frame. Rigging with a visible lay. The royal quarter's massing instead of boxes. |
| [S2 The forecourt](S2_forecourt.jpg) | The porch of the Mouseion | FAIL | CLOSE | Less sky. Clear the doorway by moving the camera toward x = −5 m. Wear on the paving, plinths and mouldings. |
| [S3 The colonnaded walk](S3_walk.jpg) | The peripatos toward the porch | FAIL | CLOSE | Cut the paving bevel from 30 mm to 6–12 mm and add mortar joints. Vary the Doric drums. Soften the far window. |
| [S4 The threshold](S4_threshold.jpg) | The great door, seen from the porch | CLOSE | CLOSE | Model the door leaves. Open the interior up by 0.5 stop. Show the far window's recess. |
| [S5 The reveal](S5_reveal.jpg) | The hall from just inside the door | CLOSE | CLOSE | Thin the haze from 0.0045 to 0.0015–0.003 per metre. Use a 20–21 mm lens tilted up. Tame the sun pools. Darken the cedar. |
| [S6 Looking up](S6_looking_up.jpg) | The clerestory and the ceiling | CLOSE | PASS | Less glow and less haze. Vary the coffers. |
| [S7 The stacks](S7_stacks.jpg) | An aisle of roll cupboards | FAIL | FAIL | Remove the black blotching. Give the rolls relief, tags and sleeves. Give the furniture weight. |
| [S8 The reading floor](S8_reading_floor.jpg) | The nave from the upper gallery | FAIL | FAIL | Frame through a gap between columns. Darken by 0.8 stop. Recover the wood of the rail. |

The full reviews are in [reviews/2026-12-21-look-bible-v1.md](../../reviews/2026-12-21-look-bible-v1.md). Version 2 and the 4K finals will replace these frames.

## Reproduce a frame

On a farm pod (see [studio/README.md](../../../../studio/README.md#the-farm)):

```bash
studio/farm/try S5_reveal review
```
