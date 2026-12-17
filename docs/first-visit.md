# First visit to the Meridian Hall

The scene imagines a working library in 2026. The reader in lapis carries a roll, walks on her own and turns towards the shelves. Pause partway and look left across the harbour. The people at the desks continue their work.

## Walk the route

1. Select **Enter the library**. Tap the scene to stop or resume. Drag to look around. W and S move along the aisle, A and D turn the view. The arrow keys also work. Sound starts off.
2. Choose **Measure the shadow**. Drag the blue marker right to the tip of the dark shadow. The slider, step buttons and arrow keys can make the same measurement. With reduced motion the visit goes straight to the table. Without WebGL 2 an illustration and the same controls carry the experiment.
3. Choose **Compare accounts**. Explore the geometry, inspect the gap or ask the catalogue “Why the difference?” Change the model distance to 5,040 stadia and see which figure it reproduces. Select **Sources** for context.
4. Choose **Measure again** to clear the dial, or **Leave table** and **Walk back** to return to the entrance. The controls menu also has **Start over**.

## Integration and checkpoints

One integrator owned the state machine, camera and renderer. Parallel work covered the hall and light, reader, other scholars and harbour, controls and sound, and the instrument, diagram and evidence. The first two local checkpoints are `4dff9e5` for the real-scale greybox and `a4d70aa` for the working integrated route.

- [World and camera anchors](../apps/web/src/world.ts) use metres, positive Y up and negative Z forward. The visitor walks 18 m at 1.25 m/s with a 1.60 m eye height. The gallery is 10 m wide. The lintel is 3.4 m high and the beams are at 8 m.
- [Visit state](../apps/web/src/main.ts) connects arrival, approach, table, measurement, comparison and return. The [renderer](../apps/web/src/stage.ts) projects the engraved ruler into screen pixels so drag distance follows the lens and viewport. The reader has an independent clock.
- The scene, figure, cloth movement and audio use procedural models. The catalogue matches questions to authored local answers. It has no live model or remote service. Unrecognized questions receive a suggested topic. The optional letter encounter remains outside this slice.

## Evidence ledger

| Source or model | What the visitor can infer | Limits |
| --- | --- | --- |
| [Strabo, Geography 17.1.8](https://www.perseus.tufts.edu/hopper/text?doc=Strab.+17.1.8) and [CEAlex, Brucheion](https://www.cealex.org/research/excavations-in-the-process-of-being-published/the-brucheion-quarter/the-cricket-ground/) | Strabo describes communal life at the Mouseion. Alexandrian houses provide material references including painted red flooring. | The gallery dimensions, harbour sightline, canopy, people and instrument are design decisions. No exact Library plan follows from these sources. |
| [Summary of the idealized method](https://www.britannica.com/biography/Eratosthenes) and [instrument model](../apps/web/src/evidence.ts) | At solstice noon, assume parallel sunlight, a spherical Earth, two sites on a meridian and overhead sun at Syene. A 250 mm upright gives a 250 × tan(7.2°) shadow, about 31.58 mm. The angle spans one fiftieth of a circle. A 5,000-stadia arc yields 250,000 stadia. | The upright is a modern demonstration. The simulation uses the unrounded result, with a small alignment tolerance for input. A zero-length shadow alone gives no circumference. |
| [Strabo, Geography 2.5.7](https://www.perseus.tufts.edu/hopper/text?doc=Strab.+2.5.7) and [University of St Andrews](https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/) | Strabo attributes 252,000 stadia to Eratosthenes. The 2,000-stadia difference is 0.8% of the shorter track, or 2.88° beyond one turn. | The original treatise is lost and the unit length is disputed. A 5,040-stadia arc reproduces the larger value mathematically. The historical reason for the gap remains unknown. |

## Verification in the hosted workspace

| Check | Outcome |
| --- | --- |
| Pinned Node and existing dependencies, `npm run check` | TypeScript passed. Six Playwright tests passed, including the isolated WebGL probe, geometry and catalogue tests, desktop measurement, keyboard return and an emulated touch visit without WebGL 2. |
| Independent review in Chromium | The reviewer completed the visit, then reproduced a short drag on mouse and touch. The original direct drag read 11.39 mm on desktop. After camera calibration the same gesture reached 31.58 mm and 7.20° on desktop and phone emulation. The reviewer repeated the source, retry and return paths. |
| Final local file | A network-disabled Chromium run walked 3 m, waited ten simulated seconds, looked around, completed the remaining 15 m, measured, compared and returned to the entrance. No remote requests were made. Another run verified the full comparison button and distance control at 667 × 375, then retry and return after rotation to 390 × 844. |
| Sound and recording | Audio signal and mute were checked programmatically. The 26-second review recording uses fixed simulation steps at 20 fps and a separately rendered stereo mix from the scene audio engine. It shows the integrated walk before final control refinements. |

Software WebGL was slow in this workspace. The recording does not establish live frame rates. Physical iOS, Android and laptop GPU tests, ten-minute frame timing and memory runs, listening and screen-reader reviews, first-time visitor trials and a historical specialist review remain open. No release was made.
