# Transport from S5 to WebGL

## One scene and two eye-level views

Render the entrance first. Put the second camera at the right side of the
nave, between columns 14 and 15, with its eye still 1.60 m above the floor.
Keep the same dressing, sun and S5 meter. The optional third camera looks up
from the S6 position. Its exposure stays fixed to the entrance too. The browser
reads the actual S5 lens from the bake. Blender's horizontal sensor fit makes
a positive vertical shift lower the horizon by the shift times the frame
**width**. The reflected camera reverses that shift.

## Receiving geometry

The bake evaluates the two studio architectural collections in the review
scene. Near the S5 frame and the middle camera, keep the detailed Ionic order.
Use the studio's draft order and railings at distance. Each repeated shaft
keeps separate charts since its sky and bounce differ. Split the evaluated
surfaces into open slabs halfway between column axes. Interpolate loop normals,
preserve object and block attributes and avoid cross-instance welding.
Subdivide long triangles on the intermediate bay boundaries too, keeping
shared chart coordinates on both sides. This avoids a single cedar triangle
running the length of the hall. The UV tests check continuous boundaries
and coverage on narrow faces, including the tiny rings at the scroll ends.

Open each lathed belt along one seam and measure its rim and generator.
Reserve extra samples around a fluted shaft, where the light changes much
faster than it does vertically. Grow the other islands across near-planar
edges with a projected overlap check. Align diagonal rails, then skyline-pack
the charts with a gutter on each side. The glTF mesh carries a named material
slot for each studio surface, a reserved constant UV0 and the shared light
and material chart in UV1. Blender glTF flips V. Reverse it once in the
shader since both bake formats start at the lower left.

The pinned Blender exporter uses one 12-bit exponential mantissa for normals
and positions. It collapsed vertices on the far side of the hall. Use a
scoped wrapper to preserve 24 bits for positions, leave unit normals at the
stock precision and snap UVs only where the winding and areas survive.
Restore the exporter in a finally block. The verifier checks the actual
meshopt decode, including triangle area, UV bounds, winding and floor extent.

## Surface maps and provenance

The [studio material library](../../../studio/alexandria/materials/library.py)
owns the recipes. [Its manifest](../../../studio/assets/manifest.json)
records CC0 terms, authors and source file hashes. No source maps ship as
standalone assets. Base colour, roughness and metallic come from the final
Principled inputs, including weathering, polish and patina. The marble and
floor use two different marble scans. Dressed limestone takes colour from a
dry boulder scan. The cedar recipe retones an oak scan. Basalt and bronze
are procedural. Those choices are visual interpretations.

Flattening normally causes the texture coordinates and Object Info random
value to change. Store inverse-transformed coordinates on vertices and restore
the source variation on faces in copies of the shader graphs. For the latter
follow [Cycles object sync](https://github.com/blender/blender/blob/main/intern/cycles/blender/object.cpp)
and the [name and lookup3 operations](https://github.com/blender/blender/blob/main/intern/cycles/util/hash.h).
Six actual emission samples from Blender 5.2.6 give bit-identical float32
values in [the regression test](../../../studio/bake/test_source_id.py).
Box projection on a rotated instance can still blend different face axes.
A baked colour chart cannot reproduce view-dependent subsurface transport.

1. Cycles bakes DIFFUSE, direct and indirect, excluding Color. This is
   irradiance divided by π. All receiver pages stay present for occlusion
   and bounce. Use the available RT HDR filter from Blender's Open Image
   Denoise library on this signal before multiplying by colour. Filtering can
   still cross narrow islands. Use `--raw` to check suspected filter artefacts.
2. Two separate emission passes sample the final base colour and the two
   scalar factors without a camera or a second lighting calculation. Surface
   bump and bevel normals act during the GI bake. Gloss uses the mesh normals.
3. The AXT1 file starts with its four ASCII bytes and a little-endian uint32
   square size. Deflate compresses eight byte planes in channel order with a
   horizontal difference predictor reset on each row. The first RGB triplet
   encodes log2(1 + 4096 × irradiance/π) / 19. Alpha is metalness. The second
   triplet stores square root of linear base colour. Alpha is roughness.
   Previews average linear inputs before encoding. There are no atlas mips.
4. A worker reverses compression and prediction directly into a double-height
   RGBA8 texture. Both layers arrive and leave together. The shader undoes the
   curves after bilinear sampling. That approximation loses some intensity at
   very sharp light transitions. Old diffuse-only EXRs still take the original
   half-float decoder path.

## Air, reflections and finish

The air box has the studio's actual bounds. Cast parallel rays through the
architectural geometry and store the highest intersection as R16F per solar
footprint. Project points onto this plane along the sun by subtracting
`z × sun.xy / sun.z` from XY. The lamp supplies normal irradiance, colour and
angular diameter. No extra lamp lights the already baked diffuse surfaces.

The probe field consists of tiny six-faced receivers on a 2.7 m grid. Bake
indirect light with the lamp on, then direct sky with the lamp and disc off.
That preserves sun bounce while avoiding double counting the shafts. Extend
interior values above the aisle roof before filtering. The six faces give
the mean and first angular moment of incident light. For radiance A + B·ω,
a diffuse face measures A + ⅔ B·n. Estimate B from opposing faces times ¾.
Store four coefficients for each colour in three adjacent RGBA16F volumes.
A positive Henyey–Greenstein lobe uses the measured first moment for air.
A separate R16F volume samples the studio's density nodes relative to the
shot's nominal density, including noise and falloff.

Integrate only up to the first visible surface or the box exit. Eight segments
evaluate density and broad illumination. A finer jittered march tests solar
visibility and transmittance along both ray legs. This is single scattering
with a point-sun mask. It omits moving shadows and the gradual solar penumbra.
A disc-free Cycles panorama supplies the background.

The polished areas of both marble and dark paving use a reflected camera at
one third of each screen dimension. Hide both floor materials, reject sky
under the walls, and filter the linear HDR result according to roughness and
view angle. Start air at the floor crossing in this pass. Other surfaces use
the incident probes at their reflected direction. The renderer's GGX integral
splits energy between the dielectric or conductor and its diffuse layer.

The camera finish approximates the studio's bright spill and warm halation
using a quarter-resolution highlight pyramid. Fringe, vignette and fixed
screen-space grain precede exposure. Sample a 48³ display LUT made through
Blender's own PNG path with white balance and AgX Medium High Contrast active,
at zero EV. Apply the shot EV once before lookup. The RGB codes already
include the output transfer. Without float colour targets the viewer keeps
probe gloss, air and AgX but omits the mirror and optical finish.

## Dressing and streaming

Reading tables, seating, ladders, cupboards and lamps share indexed geometry
and instance transforms. The roll ends use local, shelf-aligned cutouts of
the studio's original variants in a single-channel atlas. This keeps the
shelf layout without flattening half a million rolls. Their depth disappears
at oblique angles. Furniture uses studio recipe colours, local incident
probes and the same solar visibility and air. The floor collision model covers
the plinths and low furniture. Figures are outside this export.

Automatic mode loads the shared data, geometry and one coarse map per page.
At most two page requests decode in parallel, one on coarse pointers. After
the first frame, refine the nearest page and then those within two bays,
one request at a time. Beyond three bays, release the high-resolution copy.
A closer page can evict a more distant one sooner. If an upgrade fails, the
preview stays visible. The `full` diagnostic skips preview maps and residency
limits. The automatic **additional** map storage limit is 96 MiB on desktop
and 32 MiB on coarse pointers, with a 12 MB individual request limit on the
latter. Each map costs eight decoded bytes per atlas texel. The verifier
separates initial, full and all-files transfer costs from decoded storage.
Render targets, retained CPU copies and transient decoder memory are separate.
Check frame time and startup on hardware before making a performance claim.
