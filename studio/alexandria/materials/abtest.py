"""Render A/B switches for checking materials on the farm. Run it before build.py:

    AX_DENOISE=0 AX_CROP=0.2,0.7,0.0,0.65 $BLENDER --background --factory-startup \\
        --python studio/alexandria/materials/abtest.py --python studio/scripts/build.py -- --shot ...

AX_DENOISE=0 renders without the denoiser (the raw frame). AX_CROP=x0,x1,y0,y1 renders only that
part of the frame (fractions of the frame, y up from the bottom). AX_CLAMP sets the clamp on
indirect samples, AX_NOISE the adaptive-sampling threshold. AX_MAT_TEST, read by
library.build, turns material layers off: nogrime (occlusion grime, dust, floor dirt, stains),
nobump (relief, normal maps, tooling, bevel), nosss. The exposure meter (256 x 144) is untouched,
so A and B are exposed alike."""
import os

import bpy


@bpy.app.handlers.persistent
def _switch(scene, *_):
    render = scene.render
    if render.resolution_x <= 256:                         # the exposure meter
        return
    if os.environ.get("AX_DENOISE") == "0":
        scene.cycles.use_denoising = False
    if os.environ.get("AX_CLAMP"):
        scene.cycles.sample_clamp_indirect = float(os.environ["AX_CLAMP"])
    if os.environ.get("AX_NOISE"):
        scene.cycles.adaptive_threshold = float(os.environ["AX_NOISE"])
    crop = os.environ.get("AX_CROP")
    if crop:
        x0, x1, y0, y1 = (float(v) for v in crop.split(","))
        render.use_border = render.use_crop_to_border = True
        render.border_min_x, render.border_max_x = x0, x1
        render.border_min_y, render.border_max_y = y0, y1
    print(f"[abtest] denoise {scene.cycles.use_denoising}, samples {scene.cycles.samples}, "
          f"clamp {scene.cycles.sample_clamp_indirect}, noise {scene.cycles.adaptive_threshold}, crop {crop}, "
          f"materials off: {os.environ.get('AX_MAT_TEST') or 'none'}")


for _handlers in (bpy.app.handlers.render_init, bpy.app.handlers.render_pre):
    _handlers.append(_switch)
