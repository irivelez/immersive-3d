"""What the lens and the film add: glow around highlights, lateral colour, vignetting, grain.

Cycles renders a perfect pinhole onto a perfect sensor. A photograph has a little light
spill around the brightest things, colour fringes towards the corners, darker corners and
grain. Each is small; together they are much of what reads as "photographed".

The frame is rendered to a linear EXR. This module works on that scene-linear image with
numpy, then saves it through the scene's view transform (AgX, look, exposure), so the
tone mapping is exactly the one the shot asked for. Settings come from the shot's
`finish` block; `"finish": false` turns all of it off.
"""
import math
import os

import bpy
import numpy

DEFAULTS = {
    "glow": 0.035,        # share of the energy above the threshold that spreads
    "glow_threshold": 3.0,  # in display-referred linear units after exposure (1.0 = diffuse white)
    "halation": 0.35,     # share of the glow that is warm and wide (film base reflection)
    "fringe": 0.00035,    # lateral colour: relative scale of red against blue
    "vignette": 0.35,     # stops lost in the extreme corners
    "grain": 0.045,       # standard deviation of the grain, in stops, at full size
    "grain_size": 1.1,    # grain size in pixels at 3840 wide
}


def settings(shot):
    block = shot.get("finish", True)
    if block is False:
        return None
    merged = dict(DEFAULTS)
    if isinstance(block, dict):
        merged.update(block)
    return merged


def _box(array, radius, axis):
    """Box blur along one axis with edge clamping, by running sums."""
    if radius < 1:
        return array
    pad = [(0, 0)] * array.ndim
    pad[axis] = (radius + 1, radius)
    padded = numpy.pad(array, pad, mode="edge")
    total = numpy.cumsum(padded, axis=axis, dtype=numpy.float64)
    upper = [slice(None)] * array.ndim
    lower = [slice(None)] * array.ndim
    upper[axis] = slice(2 * radius + 1, None)
    lower[axis] = slice(0, -2 * radius - 1)
    return ((total[tuple(upper)] - total[tuple(lower)]) / (2 * radius + 1)).astype(numpy.float32)


def _blur(array, sigma):
    """About a Gaussian of this sigma: three box passes on each axis."""
    radius = max(1, int(round(math.sqrt(12.0 * sigma * sigma / 3.0 + 1.0) / 2.0)))
    for _ in range(3):
        array = _box(array, radius, 0)
        array = _box(array, radius, 1)
    return array


def _down(array, factor):
    h, w = array.shape[0] // factor * factor, array.shape[1] // factor * factor
    a = array[:h, :w]
    return a.reshape(h // factor, factor, w // factor, factor, -1).mean(axis=(1, 3))


def _up(array, shape, factor):
    big = numpy.repeat(numpy.repeat(array, factor, axis=0), factor, axis=1)
    big = _blur(big, factor * 0.5)
    out = numpy.empty(shape, dtype=numpy.float32)
    h, w = min(shape[0], big.shape[0]), min(shape[1], big.shape[1])
    out[:h, :w] = big[:h, :w]
    if h < shape[0]:
        out[h:, :w] = big[h - 1:h, :w]
    if w < shape[1]:
        out[:, w:] = out[:, w - 1:w]
    return out


def _sample(channel, scale):
    """Resample one channel scaled about the centre, bilinear."""
    h, w = channel.shape
    ys = (numpy.arange(h, dtype=numpy.float32) - (h - 1) / 2) / scale + (h - 1) / 2
    xs = (numpy.arange(w, dtype=numpy.float32) - (w - 1) / 2) / scale + (w - 1) / 2
    y0 = numpy.clip(numpy.floor(ys).astype(int), 0, h - 2)
    x0 = numpy.clip(numpy.floor(xs).astype(int), 0, w - 2)
    fy = numpy.clip(ys - y0, 0, 1)[:, None]
    fx = numpy.clip(xs - x0, 0, 1)[None, :]
    a = channel[y0][:, x0]
    b = channel[y0][:, x0 + 1]
    c = channel[y0 + 1][:, x0]
    d = channel[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def process(ctx, linear_path, out):
    """Finish the linear frame at linear_path and save it to out through the view transform."""
    scene = bpy.context.scene
    shot = ctx.shot
    opts = settings(shot)
    image = bpy.data.images.load(linear_path)
    w, h = image.size
    channels = image.channels
    pixels = numpy.empty(w * h * channels, dtype=numpy.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    rgb = pixels.reshape(h, w, channels)[:, :, :3].copy()
    del pixels
    k = w / 3840.0
    exposure = 2.0 ** scene.view_settings.exposure

    # glow: what is far brighter than white spills into its neighbourhood
    lum = rgb @ numpy.array([0.2126, 0.7152, 0.0722], dtype=numpy.float32)
    threshold = opts["glow_threshold"] / exposure
    weight = numpy.clip((lum - threshold) / numpy.maximum(lum, 1e-6), 0.0, 1.0)[:, :, None]
    bright = rgb * weight
    factor = 4 if w >= 1600 else 2
    small = _down(bright, factor)
    near = _blur(small, 0.004 * w / factor)
    far = _blur(small, 0.03 * w / factor)
    warm = numpy.array([1.0, 0.62, 0.42], dtype=numpy.float32)
    spill = (1.0 - opts["halation"]) * near + opts["halation"] * far * warm
    spill = _up(spill, rgb.shape, factor)
    rgb = rgb - opts["glow"] * bright + opts["glow"] * spill
    del bright, small, near, far, spill

    # lateral colour: red a touch larger than green, blue a touch smaller
    fringe = opts["fringe"]
    if fringe:
        rgb[:, :, 0] = _sample(rgb[:, :, 0], 1.0 + fringe)
        rgb[:, :, 2] = _sample(rgb[:, :, 2], 1.0 - fringe)

    # vignetting: natural falloff towards the corners
    ys = numpy.linspace(-1.0, 1.0, h, dtype=numpy.float32)[:, None] * (h / w)
    xs = numpy.linspace(-1.0, 1.0, w, dtype=numpy.float32)[None, :]
    r2 = (xs * xs + ys * ys) / (1.0 + (h / w) ** 2)
    rgb *= (2.0 ** (-opts["vignette"] * r2 * r2 ** 0.5))[:, :, None]

    # grain: multiplicative, mostly in luminance, a little in colour
    rng = numpy.random.default_rng(ctx.get("seed", 7) * 7919 + w)
    size = opts["grain_size"] * k
    grain = rng.standard_normal((h, w)).astype(numpy.float32)
    if size > 0.6:
        grain = _blur(grain[:, :, None], size * 0.5)[:, :, 0]
        grain /= max(float(grain.std()), 1e-6)
    sigma = opts["grain"] * min(k, 1.0)  # a smaller frame averages the grain of a 4K one
    chroma = rng.standard_normal((h, w, 3)).astype(numpy.float32) * 0.25
    rgb *= numpy.exp2(sigma * (grain[:, :, None] + chroma))
    del grain, chroma

    result = bpy.data.images.new("AX_finished", w, h, alpha=False, float_buffer=True)
    for name in ("Linear Rec.709", "Linear", "Linear CIE-XYZ D65"):
        try:
            result.colorspace_settings.name = name
            break
        except TypeError:
            continue
    rgba = numpy.ones((h, w, 4), dtype=numpy.float32)
    rgba[:, :, :3] = numpy.maximum(rgb, 0.0)
    result.pixels.foreach_set(rgba.ravel())
    result.update()
    result.save_render(str(out), scene=scene)
    bpy.data.images.remove(result)
    try:
        os.remove(linear_path)
    except OSError:
        pass
    print(f"[finish] glow {opts['glow']}, vignette {opts['vignette']} stops, grain {opts['grain']} stops -> {out}")
