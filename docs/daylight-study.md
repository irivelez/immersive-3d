# Daylight in the Meridian Hall

Face a shaded side of a column and press G. The court still lights the sky-facing edge. The warm return from the red pavement falls away. Use G again to compare at the same exposure. The equivalent control is **Reflected daylight** in the question-mark menu.

## How the image is made

1. A fixed directional light enters from the sea. Between the columns, each dust mote has two sunlight samples along its short path. It can cross a small shadow boundary between samples. The [visibility bake](../scripts/light/sun.mjs) projects the architecture, foliage and static casters into a 1,280 × 544 light-space depth map. Four depth comparisons soften transitions. At load time each group of four depths is packed into one RGBA texel. The extra row and column reproduce the clamped edges of the old filter. This takes about 2 MiB of extra storage per copy, and one texture lookup per receiver suffices. The paving beyond the end rail has its own shadow projection. Each crown on the quay has a delayed response to the same breeze. The floor varies the filter at sunlit gaps in the foliage. This approximates movement at the edge of the shadow and can also affect fine twigs.
2. A [CPU path tracer](../scripts/light/bounce/README.md) estimated the diffuse return inside a proxy of the hall. There are 12,180 accessible probes, 2,048 paths per probe and up to three reflections per path. The runtime samples the packed three-dimensional field in world coordinates. G removes that term at fixed exposure. The sky fill, direct sun and lamp remain.
3. [The live shader](../apps/web/src/daylight.ts) projects the reader’s joints, roll, feet and hem onto the floor and the entrance return. This approximation follows her gait even during a yield. Short tapered segments centred on the joints also estimate shade from the head, arms and carried roll on the linen and shoulders. These shapes can miss individual folds and fingers. Contact darkening helps seat desks, rail, columns and pedestal. Small contact shadows follow the writing hands. The shade on each catalogue slip follows the approaching finger in the local light of the reading lamp. The broader shadows cast by the scholars represent selected poses and stay fixed as they gesture.
4. Stipple, aggregate, surface variation and the analytically filtered bronze pavement lines belong to the material. The rail and chased canopy use an approximate reflection cube. The handrail catches a sharper highlight where the sun reaches the metal. The dial’s enamel, stem and rim use an analytic reflection of their surroundings. The harbour has a flat water mesh. The surface shader uses waves, sky and moving hull positions to approximate reflected boats, sunlight and depth. On the main stone, figure and floor materials, a distance-dependent veil grows stronger looking towards the sun. It uses the view ray and the light reaching the surface. It does not integrate through a volume. The reflections and plaster shading include authored approximations.
5. The measurement is a separate idealized noon demonstration. A 7.2° ray reaches the model through a clear roof opening. The shadow and ruler share a coordinate system, so the visitor can measure its tip without sampling the hall’s comparatively coarse depth atlas.

The split between precomputed diffuse light, view-dependent surfaces and a small dynamic component draws on the technical account of [Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra). The room, bakes and implementation here belong to Alejandría.

The working tables have small clay lamps with unlit wicks. They are separate from the light at the catalogue. Their profiles, the vessels, costume folds and tools are interpretations. The solar bake includes the ladder stiles, rungs and lower shoes. A short contact falloff anchors each foot in the shade.

## Reproduce the checks

Use the prepared workspace, an empty scratch path in `OUT` and a single browser or heavy process at a time. Run from the source root.

```sh
mkdir -p "$OUT"
node scripts/light/bounce/verify.mjs
node apps/web/scripts/rebuild-surfaces.cjs
node scripts/environment/aperture.mjs "$OUT/aperture.json"
node scripts/environment/inlay-study.mjs "$OUT/inlay.json"
node scripts/environment/shadow-study.mjs "$OUT/silhouette"
node scripts/environment/stock-study.mjs "$OUT/stock.json"
node scripts/light/studies.mjs "$OUT/frames" all
node scripts/light/studies.mjs "$OUT/angles" profile
node scripts/light/studies.mjs "$OUT/gallery" gallery 1440 900
```

The first command after directory creation verifies the packed volume. The surface check compares seeded and decoded paving and plaster. The plaster generator continues wet marks across each tile boundary before the image is encoded. Rebuild with `node apps/web/scripts/rebuild-surfaces.cjs --write` only after changing a generator. The aperture study casts 51 rays through the actual room meshes. The shadow study compares the simplified moving mask with projected actor triangles on an isolated plane. The stock study inspects contact between rolls, tags and fingers. `all` renders the opening plates, direct and reflected views, both sides of detail thresholds and interaction rays. `profile` records per-mesh submissions. These are controlled renders independent of live frame timing.

## After changing geometry

Rebuild the direct map with `node scripts/light/sun.mjs` after changing static casters. This writes `apps/web/src/sun-data.ts`. If the architecture changes substantially, revisit the indirect proxy and its [bake procedure](../scripts/light/bounce/README.md). Regenerate painted surfaces only when their source changes, using `node apps/web/scripts/rebuild-surfaces.cjs --write`.

Render `all` again after visual changes. Inspect the lights, moving figure, reverse view and detail pairs. Copy all four matching `arrival-*.webp` files to `apps/web/public`, rebuild and compare the loaded and live views using [the opening check](../scripts/review/opening.mjs). Keep the widened 85° square lens for intermediate aspect ratios. The entry script reprojects its rays around the same eye. The alternative `posters` mode is a quality sweep for choosing compression settings.
