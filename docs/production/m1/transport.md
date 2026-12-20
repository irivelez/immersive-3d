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
mips, integrate the long axis with thirteen weighted taps and vary the blend by
Fresnel and masking. The floor's roughness comes from the GLB. Under-wall sky misses
are excluded using the footprint. Air starts at the floor crossing for a mirror ray.
The real camera then integrates its own path to the paving.

This costs another geometry pass whenever the camera or lighting changes. It keeps
the far opening and columns registered during a walk, including when the reflecting
objects leave the main frame. It needs no per-bay cubemap downloads. The filter
approximates roughness and cannot resolve arbitrary relief or general glossy materials.
A device without float colour targets keeps diffuse lighting and air.
