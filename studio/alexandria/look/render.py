"""Cycles settings, the device, exposure and output."""
import math
import os
import pathlib
import tempfile

import bpy

from . import finish

BASE = (3840, 2160)


def device():
    """Pick the fastest device there is: OptiX, then CUDA, then the rest, then the CPU."""
    if os.environ.get("AX_DEVICE", "").upper() == "CPU":
        return "CPU", "CPU", []
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        try:
            prefs.refresh_devices()
        except Exception:
            pass
        found = [d for d in prefs.devices if d.type == kind]
        if found:
            for d in prefs.devices:
                d.use = d.type == kind
            return "GPU", kind, [d.name for d in found]
    return "CPU", "CPU", []


def apply(ctx, out):
    scene = bpy.context.scene
    preset = ctx.preset
    shot = ctx.shot
    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    mode, kind, names = device()
    cycles.device = mode
    ctx.device = kind
    print(f"[render] device {kind} {names}")

    cycles.samples = preset.samples
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = preset.noise
    cycles.max_bounces = preset.bounces
    cycles.diffuse_bounces = preset.bounces
    cycles.glossy_bounces = min(6, preset.bounces)
    cycles.transmission_bounces = 8
    cycles.volume_bounces = shot.get("volume_bounces", 1)
    cycles.transparent_max_bounces = 16
    cycles.sample_clamp_indirect = 10.0
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    cycles.blur_glossy = 0.5
    cycles.use_denoising = True
    for prop, value in (("denoiser", "OPENIMAGEDENOISE"), ("denoising_input_passes", "RGB_ALBEDO_NORMAL"),
                        ("denoising_prefilter", "ACCURATE"), ("denoising_use_gpu", mode == "GPU")):
        try:
            setattr(cycles, prop, value)
        except Exception as error:
            print(f"[render] could not set {prop}: {error}")

    render = scene.render
    render.resolution_x = round(BASE[0] * preset.scale / 2) * 2
    render.resolution_y = round(BASE[1] * preset.scale / 2) * 2
    render.resolution_percentage = 100
    render.film_transparent = False

    view = scene.view_settings
    for prop, value in (("view_transform", "AgX"), ("look", shot.get("look", "AgX - Medium High Contrast"))):
        try:
            setattr(view, prop, value)
        except Exception as error:
            print(f"[render] could not set {prop}: {error}")

    # White balance: the colour temperature that should look white. Above 6500 K warms the
    # frame, as a photographer neutralizes the blue skylight that fills an interior.
    kelvin = shot.get("white_balance")
    if kelvin and hasattr(view, "use_white_balance"):
        view.use_white_balance = True
        view.white_balance_temperature = float(kelvin)
        view.white_balance_tint = float(shot.get("white_balance_tint", 0.0))
        print(f"[render] white balance {float(kelvin):.0f} K")

    exposure = shot.get("exposure", "auto")
    if exposure == "auto":
        view.exposure = meter(ctx) + shot.get("exposure_bias", 0.0)
    else:
        view.exposure = float(exposure)
    print(f"[render] exposure {view.exposure:+.2f} EV")

    # Cycles judges convergence on scene-linear values, before the exposure brightens the
    # frame. A dark interior metered up by four or five stops would stop sampling its
    # shadows after a few dozen samples, and the denoiser turns what is left into black
    # blotches. Tighten the threshold by the brightening and never loosen it; the sample
    # cap still bounds the time. Set after meter(), which keeps its own threshold.
    cycles.adaptive_threshold = preset.noise * min(1.0, 2.0 ** -view.exposure)
    print(f"[render] adaptive threshold {cycles.adaptive_threshold:.5f}")
    ctx.final_out = str(out)
    ctx.linear_out = None
    if not ctx.clay and finish.settings(shot) is not None and pathlib.Path(out).suffix.lower() != ".exr":
        ctx.linear_out = str(out) + ".linear.exr"
        output(ctx.linear_out)
    else:
        output(out)


def output(out):
    render = bpy.context.scene.render
    image = render.image_settings
    try:
        image.media_type = 'IMAGE'
    except Exception:
        pass
    suffix = pathlib.Path(out).suffix.lower()
    if suffix in (".jpg", ".jpeg"):
        image.file_format = 'JPEG'
        image.color_mode = 'RGB'
        image.quality = 93
    elif suffix == ".exr":
        image.file_format = 'OPEN_EXR'
        image.color_mode = 'RGB'
        image.color_depth = '32'  # the sun and its reflections overflow half floats
    else:
        image.file_format = 'PNG'
        image.color_mode = 'RGB'
        image.color_depth = '16'
        image.compression = 20
    render.filepath = str(out)


def meter(ctx):
    """Meter like a camera: render a tiny linear frame and return the exposure, in stops,
    that puts its log-average luminance on middle grey. The brightest 2 % (the sun,
    flames, blown windows) is held back so it cannot drag the whole frame down."""
    import numpy

    scene = bpy.context.scene
    render, cycles = scene.render, scene.cycles
    saved = (render.resolution_x, render.resolution_y, cycles.samples, cycles.adaptive_threshold, render.filepath)
    render.resolution_x, render.resolution_y = 256, 144
    cycles.samples = 64 if ctx.preset.volumes else 32
    cycles.adaptive_threshold = 0.1
    path = os.path.join(tempfile.mkdtemp(prefix="ax_meter_"), "meter.exr")
    output(path)
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(path)
    pixels = numpy.empty(image.size[0] * image.size[1] * image.channels, dtype=numpy.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1, image.channels)[:, :3]
    luminance = numpy.clip(rgb @ numpy.array([0.2126, 0.7152, 0.0722], dtype=numpy.float32), 1e-7, None)
    luminance = numpy.minimum(luminance, numpy.percentile(luminance, 98.0))
    average = float(numpy.exp(numpy.mean(numpy.log(luminance))))
    bpy.data.images.remove(image)
    render.resolution_x, render.resolution_y, cycles.samples, cycles.adaptive_threshold, render.filepath = saved
    stops = math.log2(0.18 / average)
    print(f"[render] metered log-average luminance {average:.5f} -> {stops:+.2f} EV")
    return stops
