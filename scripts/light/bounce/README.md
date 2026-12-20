# Indirect light in the Meridian Hall

This original CPU bake models the hall at the time of the initial lighting study. The [Afterlight technical account](https://developers.openai.com/blog/building-afterlight-with-astra) informed the split between expensive static light transport and changing reflections. This experiment stores the diffuse part in a single volume that both actors and scenery can sample. It uses no Afterlight code, textures or meshes.

## Runtime contract

Copy `src/irradiance.ts` beside the rendering modules. Construct one texture with `createIrradiance()` and share the same uniform across materials. Use a world position in metres after instancing and skinning. Sample within the room only, since the exterior would clamp to the closest cell. The field contains bounced light only. Keep the direct sun and any explicit visible-sky term separate. Reduce any earlier approximation of ambient reflected light to avoid counting it twice.

```glsl
uniform highp sampler3D uExchange;
vec3 uvw = (worldPosition + vec3(5.,0.,28.)) / vec3(10.,8.,32.);
vec3 E = texture(uExchange, uvw).rgb * 2.0;
```

Add E once to linear irradiance before the diffuse BRDF. A plain Lambert material uses base color × E / π. Avoid applying a second division by π in Three’s lighting chunks. Toggle this contribution only, at fixed camera, exposure and time, and check plaster near the red pavement. Keep view-dependent highlights independent of this volume. The map has 20 × 12 × 64 cell centres, X fastest, spanning X = −5 to 5, Y = 0 to 8 and Z = −28 to 4. The linear RGBA8 texture requires 61,440 bytes of pixel data and no mipmaps. The generated TypeScript alone compressed to 17,110 bytes at gzip level 9. Measure the actual build separately.

### Lossless storage of the quantized volume

Each cell first borrows the three bytes at the same X and Y on the previous Z plane, or zero at the far edge. Call the remaining channel differences R, G and B. The encoder stores R − 2G, G and B − G, exploiting the correlation in the red light returning from the paving. A bias of eight fits the most frequent residuals into four bits. A fifth bit marks larger changes and sends the decoder to the next high nibble at the end of the stream. Reconstruction adds the transformed channels and the previous plane modulo 256. The packer and the Three.js test independently compare all 46,080 original RGB bytes.

## Method and controls

The C++ baker traces an original proxy model with boxes, cylinders, an annular canopy, fixed desks, shelf wall, rail, portico, roof openings and entrance. It uses deterministic rotated Halton sampling. A uniform sphere of rays at each valid cell estimates the angular mean incoming radiance times π. This is the diffuse irradiance averaged over receiver orientations. At every Lambertian hit it tests visibility of the sun toward normalized (−1, 0.75, −0.6) with linear RGB irradiance (6, 4.522, 2.773) at normal incidence. It then continues on a cosine-weighted hemisphere. A ray escaping after one or more bounces samples a sky and harbour gradient. Paths that immediately see the sky contribute zero to the bake. The angle of the separate measurement demonstration never changes the hall sun.

- At 2,048 paths per accessible probe, 12,180 sites traced 24,944,640 paths with up to three diffuse reflections. The other 3,180 grid points lie in solids. They are padded from adjacent cells for interpolation. All paths are traced offline. The proxy floor uses mean linear reflectance (0.327, 0.1302, 0.0734).
- Mean incident RGB for all free sites was (0.384, 0.156, 0.071). Of this, the red channel received 0.273 at the first reflection, 0.082 at the second and 0.029 at the third. Keeping identical geometry, paths and sunlight while replacing the red floor with gray of nearly equal luminance gave (0.270, 0.176, 0.101). The floor affects the predicted colour of the light.
- At X = 0.25 and Y = 1.667, the Z = 2.75 entrance sample has red irradiance 0.112, versus 0.479 at Z = −9.75. The highest channel anywhere was 1.571 before packing into the 0–2 range. Quantization error never exceeded 0.003922. A second 256-path bake differed from the 2,048-path result by mean absolute RGB (0.0163, 0.0088, 0.0047). The samples are nested, so an independent accuracy bound remains unmeasured.
- `verify.mjs` passed on Three.js r187 and pinned Node. It loads the real module and checks every decoded byte, probe orientation at two known points, texture size, colour space, clamping and linear filtering. No GPU, rendered-image or physical-device claim follows from this module check.

**Limits.** Each probe stores a single RGB triplet. It cannot distinguish a downward-facing ceiling from an upward-facing floor at the same point. It smooths light near jambs and can bleed through thin barriers. Fluting, individual rolls, people, foliage, small fittings, shelf lamps, direct shadows and metallic reflections are omitted from the indirect model. The proxy and the exterior lighting are approximations. Rebuild the proxy and rebake when relevant geometry, sun direction, floor colour or openings change. For closer agreement on fixed surfaces, compare per-surface directional lightmaps against this volume at matched exposure. Keep the volume available for moving people.

## Repeat locally

Run in the prepared checkout from the repository root. This uses the available compiler, OpenMP and Python standard library. Regenerate the packed file in a fresh scratch directory. Compare hashes before changing any tracked files.

```sh
ROOT=$PWD
WORK=$(mktemp -d)
cd "$WORK"
g++ -O3 -std=c++17 -Wall -fopenmp -ffp-contract=off -o bake "$ROOT/scripts/light/bounce/bake.cpp"
./bake 256 >coarse.bin
./bake 2048 >full.bin
python3 "$ROOT/scripts/light/bounce/pack.py" coarse.bin <full.bin >limits.json
cd "$ROOT"
cmp "$WORK/src/irradiance.ts" apps/web/src/irradiance.ts
node scripts/light/bounce/verify.mjs
```

The test checks the version in the app against the tracked limits. Regenerate both the TypeScript data and the limits together after an intentional lighting change. Inspect matched frames to assess the effect. Library differences can change the last bit near a visibility boundary.
