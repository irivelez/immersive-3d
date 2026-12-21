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
Reserve extra samples around a fluted shaft, where lighting changes quickly
across the grooves. Concentrate vertical samples in the first two drums and
across the short profiles of the mouldings. Move each tiny V-shaped joint
between texel centres. When a centre fell in such a gap, bilinear filtering
turned 3.5 mm of dark marble into a band thirty or more screen pixels wide.
Grow the other islands across near-planar edges with a projected overlap check. Align diagonal rails, then skyline-pack
the charts with a gutter on each side. The glTF mesh carries a named material
slot for each studio surface, a UV0 for close marble detail and the
shared light and material chart in UV1. UV0 is zero elsewhere.
Blender glTF flips V. Reverse it once in the shader since both bake formats
start at the lower left.

For the focal pair, retain the review bases and capitals but replace the
shaft grids with the studio's six-step flute ends and 1.5 mm bevels.
On the two plain rings that meet a flute cut, align the angular samples
with the cut, preserving radius and height. This keeps the first 3 mm
from twisting when a quad is triangulated. Fan the large circular cap
from its centre to keep tiny triangles out of its rim.

The pinned Blender exporter uses one 12-bit exponential mantissa for normals
and positions. It collapsed vertices on the far side of the hall. Use a
scoped wrapper to preserve 24 bits for positions, leave unit normals at the
stock precision and snap UVs only where the winding and areas survive.
Restore the exporter in a finally block. Deflate compresses each finished meshopt GLB and the lighting fields for
transfer when it saves space. The manifest records the original byte count
and the hash and byte count of the packed file. The browser checks both
lengths before passing the unchanged binary to the loader. The verifier
checks the hash as well as the actual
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
For rotated instances, transform the normal too, then reproduce the signed
[Cycles box projections](https://github.com/blender/blender/blob/main/intern/cycles/kernel/svm/image.h)
using three planar lookups. A [four-object test](../../../studio/bake/check-projection.py)
on Blender 5.2.6 measured a mean absolute difference of 0.0000001 in linear
colour after joining, with 0.0000014 at the 99th percentile.
A baked colour chart cannot reproduce view-dependent subsurface transport.

1. Cycles bakes DIFFUSE, direct and indirect, excluding Color. This is
   irradiance divided by π. All receiver pages stay present for occlusion
   and bounce. Use the available RT HDR filter from Blender's Open Image
   Denoise library on this signal before multiplying by colour. Filtering can
   still cross narrow islands. Use `--raw` to check suspected filter artefacts.
2. Two separate emission passes sample the final base colour and the two
   scalar factors without a camera or a second lighting calculation. Surface
   bump and bevel normals act during the GI bake. Gloss uses the mesh normals.
3. The AXT2 file starts with its four ASCII bytes and a little-endian uint32
   square size. Subtract green from red and blue modulo 256 in each triplet,
   then difference each row horizontally. Deflate the eight byte planes.
   Compared with AXT1 this reduced the first 36 m map set from 85,859,709
   to 66,825,329 bytes. Every decoded byte was identical. The first RGB triplet
   encodes log2(1 + 4096 × irradiance/π) / 19. Alpha is metalness. The second
   triplet stores square root of linear base colour. Alpha is roughness.
   Previews average linear inputs before encoding. To keep startup small
   they round light chroma in steps of two codes, preserve light green, and
   round surface green, surface chroma and the scalar factors in steps of
   two, four and eight respectively. This reduction is lossy and affects
   only preview pages. There are no atlas mips.
4. A worker reverses compression and prediction directly into a double-height
   RGBA8 texture. Both layers arrive and leave together. The shader undoes the
   curves after bilinear sampling. That approximation loses some intensity at
   very sharp light transitions. Old diffuse-only EXRs still take the original
   half-float decoder path.
5. A separate emission pass samples the low marble on both focal columns
   into UV0. Encode the square root of linear luminance in a deflated R8
   map. At close range replace the coarse luminance while retaining chroma
   from the page. Fade back to the page as the projected footprint grows
   and before the end of the detailed drums. This leaves the scan, grime
   and veins at their original world positions.
6. A 512² RGBA tile stores calibrated luminance for marble, paving,
   limestone and cedar in separate channels. Sample the difference between
   the pixel and chart footprints to restore only detail a page misses.
   The fine layer uses world coordinates. Per-block offsets, rotations and
   anti-tiling still come from the coarser baked layer. A separate shader
   integrates the ashlar and paving joints over the screen footprint and
   restores only contrast lost below chart resolution. The continuous
   basalt strips have no added grid.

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
visibility and transmittance along both ray legs. Compare four neighbouring
solar heights and then interpolate their visibility. Interpolating the
heights themselves can create blockers in open air. This is single scattering
with a filtered point-sun mask. It omits moving shadows and the gradual solar penumbra.
A disc-free Cycles panorama supplies the background.

The main HDR sensor separates direct in-scattering into alpha and leaves
its colour residual in RGB. A 5 × 5 filter averages shaft energy between
pixels at similar depths. It leaves the lit surface intact and rejects
samples across a foreground edge. Recombine before display and use the
unfiltered sum for the highlight pyramid. Reflected views use alpha for
coverage and keep the entire integral in RGB.

The polished areas of both marble and dark paving use a reflected camera at
one third of each screen dimension. Hide both floor materials, reject sky
under the walls, and filter the linear HDR result according to roughness and
view angle. Project the vertical reflection spread from the actual paving
point to the hall envelope. Widen the horizontal filter for the elevated
part of the lobe. Normalise the visible part of the lobe by its sampled
coverage. Use incident probes for the wide-angle tail and where no
reflection ray is available. Start air at the floor crossing in this pass. Other surfaces use the incident probes at
their reflected direction plus the direct GGX highlight of the studio lamp.
For each bronze door leaf, project the rough reflection onto the opening,
accounting for the narrowing lobe at grazing incidence. Integrate the
sky on either side of the horizon with separate quadrature intervals.
The renderer's GGX integral splits energy between the dielectric or
conductor and its diffuse layer.

The bronze screen sits behind the far end of the haze box. A second grid
inside the window recess sits 15 cm in front of the bronze border. Keep its
six directional measurements separate in a 4 × 7 ambient cube grid. For a
reflection toward the hall, weight the three visible faces by the squared
direction components. The diagonal bars of the original screen wind inward.
In the studio's `Part.bar`, the face order follows `side × direction`, while
the depth uses the opposite cross product. Both the normals and the faces
point inward, so a normal-versus-winding test misses it. Shade both sides
of the patinated screen and orient the geometric normal toward the eye.

On a sloped edge looking out, integrate the studio sky above and below
the horizon. For normal `n`, mirror direction `r` and cosine `c = n·r`,
the vertical spread from tangent-plane slopes is
`2 roughness² √(n.z² + c² − 2 c n.z r.z)`. This preserves a reflection
when the centre of the lobe sits just below the horizon. It ignores some
occlusion between bars. The square frame retains the broader hall field.

Four bilinear samples at ±0.43 pixels on each axis soften isolated
stair steps along the mouldings and grille. This changes neither the
exposure nor the number of colour reads. The camera finish approximates
the studio's bright spill and warm halation
using a quarter-resolution highlight pyramid. Fringe, vignette and fixed
screen-space grain precede exposure. Sample a 48³ display LUT made through
Blender's own PNG path with white balance and AgX Medium High Contrast active,
at zero EV. Apply the shot EV once before lookup. The RGB codes already
include the output transfer. Without float colour targets the viewer keeps
probe gloss, air and AgX but omits the mirror and optical finish.

## Dressing and streaming

At the focus, the two nearest nave reading sets use the same light,
colour, roughness and metalness bake as the architecture. Their geometry
leaves the instanced set. The page boundary runs through both tables,
so assign all their faces to the focal page as a unit. Keep the studio
triangulation of the curled papyrus and use the face normal at folds where
the smooth normal points inward. The original world bounds keep the tables
and seats solid during the walk.

Other tables, seating, cupboards and lamps share indexed geometry
and instance transforms. The roll ends use local, shelf-aligned cutouts of
the studio's original variants in a single-channel atlas. This keeps the
shelf layout without flattening half a million rolls. Their depth disappears
at oblique angles. Furniture uses studio recipe colours, local incident
probes and the same solar visibility and air. AXD2 adds a shared 512²
luminance map from the calibrated oak scan for tables and seats. Project
it on local axes at the studio scale and filter with mipmaps. The floor
collision model covers the plinths and low furniture. Figures are outside this export.

Automatic mode loads the shared data, geometry and one coarse map per page.
At most two page requests decode in parallel, one on coarse pointers. After
the first frame, refine the nearest page and then those within two bays,
one request at a time. Beyond three bays, release the high-resolution copy.
A closer page can evict a more distant one sooner. If an upgrade fails, the
preview stays visible. The `full` diagnostic skips preview maps and residency
limits. The automatic **additional** map storage limit is 96 MiB on desktop
and 32 MiB on coarse pointers, with a 12 MB individual request limit on the
latter. A separate plan limits unique asset downloads over the entire walk
to 149 MB or 59 MB respectively. This reserves 1 MB for the app. Prioritise
the densest page and then the entrance. A page that does not fit stays
coarse. Keep the compressed bytes of each successful promotion in memory
for the walk. Each decode receives a copy so a worker transfer cannot
detach the cached buffer. Revisiting an evicted page therefore works
even after an HTTP cache eviction. Each paired map
costs eight decoded bytes per atlas texel. The verifier
separates initial, full and all-files transfer costs from decoded storage.
Render targets, retained CPU copies and transient decoder memory are separate.
Check frame time and startup on hardware before making a performance claim.
