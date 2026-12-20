# What makes Afterlight’s light convincing?

**Reference audit · 17 December 2026 UTC · Alexandria baseline 3aeabcb**

Stand under the windows in [Afterlight](https://afterlight-piscine-des-ormes.openai.chatgpt.site/). Face the tiled wall and switch bounced light with G or the pause menu. In [Thomas Ricouard’s fixed-exposure comparison](https://developers.openai.com/blog/building-afterlight-with-astra#tracing-daylight-back-to-the-opening), colour returns to the shaded wall while the direct sun patches stay put. For Alexandria, the equivalent test is the shaded side of a limestone column beside a sunlit red floor. Compare the warm reflection at its foot with the cooler shaft higher up. The framed sea stays bright.

## What the creator documented

Ricouard’s [12 December announcement](https://x.com/Dimillian/status/2131676819099361417) and [engine description](https://x.com/Dimillian/status/2131676822584844724) were followed by his [13 December engineering account](https://developers.openai.com/blog/building-afterlight-with-astra). The later account defines the division of work more precisely. These implementation details are author reports. His [article text](https://developers.openai.com/blog/building-afterlight-with-astra.md) matched the earlier research copy byte for byte on recheck.

- **Static diffuse transport.** A custom CPU path tracer in C++ uses geometry and simplified materials. The original pool averages 768 samples per lightmap pixel, up to five bounces per path. Lightmaps hold surface illumination. A grid of diffuse probes serves objects without maps. Separating unbounced sky from interreflected light makes the G comparison possible. The browser records static sun visibility in a shadow map once. Moving toys in the second pool use another shadow map. One later bake reportedly took 41 minutes on the author’s Mac. This tells us little about our bake duration.
- **Live rendering.** Three.js handles meshes, cameras and WebGL 2 drawing. GLSL shades each view. Reflection probes approximate gloss on walls. A mirrored camera draws puddles, costing another scene view. A moving flashlight uses a separate GPU approximation for one bounce with visibility checks. High dynamic range math supports tone mapping to standard displays. WebGPU can present HDR highlights on compatible hardware. Exposure adapts during play and was locked for the comparison.
- **Surface detail.** The base image carries surface colour without shine. Shaders shape recessed grout, finish and local normals. Damage follows the waterline and fittings. A generator scattered 2.4 million small fragments. Visibility and projected size determine what gets drawn. Larger pieces contribute individually to shadow and lighting calculations.
- **Direction.** A concept image established the geometry and light. Walking exposed weak views of the courtyard. The team revisited the same defects from multiple positions. In the [marble bath](https://afterlight-piscine-des-ormes.openai.chatgpt.site/?start=iris), one drawing controls the skylight, bake filter and live projection. Ricouard explicitly describes redirecting that beam. Sound follows actual travel after collisions and changes through openings.

## Where Alexandria can gain the most

The following comparisons use the original checkout’s `apps/web/src`. The right column gives production recommendations.

| Observed in Alexandria | Change and acceptance test |
| --- | --- |
| `room-floor.ts` paints floor illumination, contact, leaves and glints into one canvas lightmap. `reader.ts` computes a different pattern over the body. | Share one sun and one occluder model. Move a shoulder and foot through the same boundary as the floor. Keep contact under the planted sandal. Use a small set of local diffuse samples for moving actors if it visibly improves the match. |
| `room.ts` combines a hemisphere, directional sun and vertex tints. The earlier Cycles calibration proved a 64 × 64 transfer on a wall. | Use installed Cycles to bake a complete bay. Keep sun visibility, sky and indirect diffuse separately inspectable. Exclude direct light and receiver colour from the indirect map. Replace overlapping fill and tints. Check range before encoding, gutters at mip levels and linear per-channel agreement at fixed exposure. Rebuild when openings, sun or major reflectances change. |
| `room-materials.ts` approximates the room in a painted cubemap. `instrument.ts` combines metal with drawn gradients and a geometric shadow. | Burnish the rail where hands touch it. Give the dial a local reflection of this hall and vary roughness. Keep engraved lines stable while the highlight travels. Isolate the 7.2° demonstration ray from the oblique room sun and derive both shadow and answer from one calculation. |
| `stage.ts` constructs the whole visit together. The earlier build uses a 2.1-megapixel cap and reduces scale during slow travel. | Assemble a playable entrance first. Delay close-up assets and reflection work. Report actual drawing-buffer dimensions through movement, inspection and return. Make the view back towards the sea a required shot. |

## A useful difference in loading

I inspected the [public document](https://afterlight-piscine-des-ormes.openai.chatgpt.site/) at revision `cbcadd3607ddd9e11543`. It offered performance retry and a bounced-light toggle. The earlier captured page listed ten module preloads. This revision listed twelve plus the entry module.

| JavaScript inventory | Decoded bytes | Estimated gzip bytes |
| --- | ---:| ---:|
| Afterlight entry | 1,431,935 | 558,269 |
| Afterlight acoustics | 1,333,717 | 851,096 |
| Remaining eleven declared scripts | 1,159,386 | 465,732 |
| **All thirteen** | **3,925,038** | **1,875,097** |
| Alexandria original single JS bundle | 673,121 | 179,841 |

To reproduce, read the document’s module script and modulepreload URLs relative to its base. All thirteen returned JavaScript with HTTP 200. Count decoded bytes and gzip each body separately at level 9. Apply the same compression to Alexandria’s production JS. Exclude images, lightmaps, CSS, runtime requests and headers. This inventory establishes neither actual transfer order nor first input. At 4 Mbps, sending the entire estimated Afterlight set alone would occupy 3.75 seconds of ideal throughput. Keep sound outside Alexandria’s initial download when practical. Test the resulting input latency directly.

## Two tests worth borrowing

1. Freeze simulation, grain, exposure and resolution. Compare the same view on either side of each visibility switch, ten micrometres apart, facing both ways. Inspect any full-frame change. Repeat at walking speed to expose late assets and unstable reflections.
2. For a dark square in a reflection, check overlapping surfaces before retuning light. The reported pool defect was depth fighting between slab and finish. Save the camera, movement direction and three nearby poses for regression.

A physically lit library with convincing people adds a challenge absent from the abandoned pool. The decisive review is the reader crossing sun into shade, the hand taking a roll and the return journey at normal speed.
