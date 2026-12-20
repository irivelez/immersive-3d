# Transport from S5 to WebGL

## Receivers

`bake.py` calls `alexandria.scene.run` with the S5 module list, review preset and
`no_render`. The normal exposure meter runs before changes to the scene. The bake reads
evaluated instances in the two architectural collections, including modifiers, linked
column meshes, material slots and split normals. Non-architectural modules remain in
Cycles for occlusion and bounce. They are not part of the browser GLB.

Each repeated column has its own lightmap charts. A shaft beside the door sees different
sky and bounce from one in the middle. Sharing its lightmap would repeat a highlight
down the nave. A world-space cut through the gap between columns can page the mesh
without splitting the drums. Intersections interpolate loop normals and create no caps.
All page receivers stay in the scene during every bake. Each GLB groups triangles by
material, retains the library names and carries two UV sets. The first is a metre-scale
planar projection for future tiles. The second is the lightmap.

The UV packer recognises closed quad belts on lathed forms, opens one seam and measures
the generator and rim. The general path grows near-planar islands across shared edges
while checking projected overlap. A skyline packer searches for the highest common
density that fits. Lower reachable surfaces and smooth shafts get full density, raised
walls 65%, overhead surfaces 42%, and exterior faces 12%. Each island reserves the
specified padding **on each side**. Cycles extends the borders into that space. Use
linear filtering without unbounded mip levels. The optional preview is a box average
in linear light with a reduction factor no greater than the padding.

The pinned Blender exporter has a 12-bit shared exponential mantissa for meshopt.
A hall-scale export lost 8,202 triangles to zero area and flipped 502 winding tests.
We set the in-process exporter's mantissa to 24 bits for this call, restoring it in
a finally block. No Blender files change. Validate after decoding, especially after
a Blender upgrade. The GLB carries scalar palette proxies. A linked texture or node
group needs a matching runtime material. Merging also changes object-space mapping and
per-object randomness, so rebake and compare when those modules arrive.

## Light and air

Cycles bakes `DIFFUSE` with direct and indirect terms, excluding Color. Albedo is applied
once in the shader. This quantity already includes the Lambert normalization. There is no
second sun or AO multiply on top. The linear RGB half-float ZIP EXR is decoded in a worker
using the project's Three r187 EXRLoader. Blender glTF flips V to top-left while EXRLoader
stores the bottom row first, so the shader reverses V once on `uv1`.

The Linux Blender distribution includes [Open Image Denoise](https://www.openimagedenoise.org/documentation.html).
Its lightmap network reported unsupported input features on this build. We use the
available RT HDR filter on CPU, before half-float conversion. Denoising an atlas is
imperfect. Its convolution sees adjacent islands, and a narrow strip may get few samples.
Use `--raw` to distinguish these artefacts from modelling errors.

The volume is bounded by the same hall limits as the studio box. Haze density, colour
and anisotropy come from the shot. Extinction is scattering density times RGB colour.
The field has two parts.

1. In Blender Z-up space, project a point onto the floor along the solar ray using
   `p.xy − p.z × sun.xy / sun.z`. The highest architectural hit at each footprint is
   stored as R16F. Each camera ray samples this field between the eye and its first
   surface or the box exit. Visible samples contribute the measured solar irradiance,
   Henyey–Greenstein phase and transmittance along both legs. A fixed screen-space
   jitter breaks up bands. The mask is a point-sun approximation and does not include
   future moving people, props or the sun disc's gradual penumbra.
2. Each interior cell has six diffuse probe faces. Capture indirect energy with the
   original sky, then direct sky without the disc. This retains sun bounce while
   keeping the explicit beam out of the probes. Extend the indoor aisle field over
   the roof before filtering to avoid bright outdoor probes bleeding through it.
   Probe interpolation is intentionally broader than the sun visibility field.
   For incident radiance `A + B · ω`, a cosine-weighted face measures
   `A + ⅔ B · n`. The mean of six faces gives A. Three opposed differences
   times ¾ give B. Pack the four coefficients in RGBA16F for each colour.
   The first moment of Henyey–Greenstein is g, so scattering toward the eye
   samples `A + g B · ray` where the ray points away from the eye.

A separate disc-free Cycles panorama supplies the sky seen through the openings.
A second camera integrates the tiny disc in 32-bit scene linear values, subtracting
the same view without it. The bake checks longitude and latitude against the studio
sun vector. The display lookup is a 48³ RGB grid sampled by writing a linear ramp
through Blender's AgX and the active look with exposure temporarily at zero. The
browser applies `2 ** exposure` before lookup. The table contains sRGB display
values. Do not add another output transfer function.

## Honed stone

The planar pass draws the static hall without its paving at one third of each screen
dimension from a reflected camera. Store linear RGBA16F, blur the short axis with
mips and integrate the long axis with thirteen weighted taps. The floor's roughness
comes from the GLB. Under-wall sky misses
are excluded using the footprint. Air starts at the floor crossing for a mirror ray.
The real camera then integrates its own path to the paving.

Three r187 binds its 16 × 16 half-float GGX lookup to the `dfgLUT` uniform.
Use its roughness and view-angle response for the specular share of each blockout
dielectric. This approximates the lower-layer attenuation in the
[Cycles Principled closure](https://github.com/blender/blender/blob/main/intern/cycles/kernel/svm/closure.h#L413-L440).
Off the floor, sample the probe field half a cell away from the surface using
the reflected direction. Damping the first moment by roughness squared broadens
the lobe. This cannot reproduce distinct reflected windows on curved shafts.

The mirror costs another geometry pass whenever the camera or lighting changes. It keeps
the far opening and columns registered during a walk, including when the reflecting
objects leave the main frame. It needs no per-bay cubemap downloads. The filter
approximates roughness and cannot resolve arbitrary relief or general glossy materials.
A device without float colour targets keeps diffuse lighting and air.

## Streaming

The blockout loads every mesh, the shared sky and fields, and a coarse lightmap
for each page that has one. The short entrance slab has only its original map.
Keep at most two page decoders active, or one on coarse pointers. After the
first frame, refine the nearest page, then others within two bays, one at a time.
Drop detailed maps more than three bays away. A nearer map can also evict a
farther one when space is tight. A network failure during refinement leaves the
preview visible. The explicit `full` capture tier skips previews and these limits.

Automatic mode budgets **additional** RGBA16F texture storage of 96 MiB on desktop
and 32 MiB on coarse pointers. The latter also skips an individual upgrade over
12 MB on disk. These are provisional limits, applied before requesting the EXR.
They exclude the base scene, decode buffers and retained CPU data. Test both
memory pressure and image stability at page edges on real devices.

The dense version will also need geometric levels of detail. Keep a continuous
low-detail silhouette and the end window loaded. Prefetch detailed architecture
one page ahead, swap its mesh and lightmap as a pair and evict both behind the
visitor. Preserve unique charts for the major columns. Bake shelves as receivers
and use instanced rolls with shared geometry and materials, per-instance transforms
and tint, the local irradiance field and a sun visibility lookup. Shelving needs
denser probes and occlusion checks before that will work inside dark niches.
The current page contains no runtime rolls, figures or moving shadows.
