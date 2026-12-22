"""Sample the shot's display transform through Blender's own render output path."""
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np


def _display(sc, samples, path):
    """Round-trip through PNG so AgX and the scene's active look run exactly once."""
    render = sc.render
    settings = render.image_settings
    view = sc.view_settings
    previous = (settings.file_format, settings.color_mode, settings.color_depth,
                settings.color_management, render.dither_intensity, view.exposure)
    height, width, _ = samples.shape
    image = bpy.data.images.new("AX_display_samples", width, height, alpha=True, float_buffer=True)
    encoded = None
    try:
        # Float images are scene-linear. The viewer applies the shot EV before lookup.
        image.pixels.foreach_set(samples.ravel())
        image.update()
        settings.file_format = 'PNG'
        settings.color_mode = 'RGBA'
        settings.color_depth = '8'
        settings.color_management = 'FOLLOW_SCENE'
        render.dither_intensity = 0
        view.exposure = 0
        image.save_render(str(path), scene=sc)
        encoded = bpy.data.images.load(str(path), check_existing=False)
        encoded.colorspace_settings.name = 'Non-Color'
        values = np.empty_like(samples)
        encoded.pixels.foreach_get(values.ravel())
        return np.rint(values * 255).astype(np.uint8)
    finally:
        (settings.file_format, settings.color_mode, settings.color_depth,
         settings.color_management, render.dither_intensity, view.exposure) = previous
        if encoded is not None:
            bpy.data.images.remove(encoded)
        bpy.data.images.remove(image)


def write_look(sc, out):
    """Write RGBA8 display codes, R fastest, for trilinear sampling as raw data."""
    if sc.view_settings.view_transform != 'AgX' or sc.display_settings.display_device != 'sRGB':
        raise ValueError("The bay display LUT requires AgX on the sRGB display")
    size, low, high = 48, -14, 8
    stops = np.linspace(low, high, size, dtype=np.float32)
    ramp = np.exp2(stops)
    samples = np.ones((size, size, size, 4), dtype=np.float32)
    samples[..., 0] = ramp
    samples[..., 1] = ramp[:, None]
    samples[..., 2] = ramp[:, None, None]
    # Both Blender buffers start at the lower left, so PNG row order cancels out.
    with TemporaryDirectory(prefix="ax_colour_") as temp:
        rgba = _display(sc, samples.reshape(size, size * size, 4), Path(temp) / "display.png")
    cube = rgba.reshape(samples.shape)
    t = np.arange(size)
    neutral = cube[t, t, t, :3].astype(np.float32)
    grey = neutral.mean(axis=1)
    mid = np.interp(np.log2(.18), stops, grey)
    white = np.interp(0, stops, grey)
    # White balance intentionally moves the grey ramp away from the diagonal.
    limit = 60 if getattr(sc.view_settings, "use_white_balance", False) else 6
    if (np.ptp(neutral, axis=1).max() > limit or np.diff(grey).min() < -1
            or grey[0] > 12 or grey[-1] < 245 or not 80 < mid < 150
            or not 155 < white < 245 or not np.all(cube[..., 3] == 255)):
        raise ValueError(f"Unexpected AgX grey ramp (display codes): {grey.tolist()}")
    print(f"[bay] {sc.view_settings.look} LUT: 18% grey {mid:.1f}, 1.0 white {white:.1f} / 255")
    (out / "agx.bin").write_bytes(cube.tobytes())
    return {"size": size, "low": low, "high": high}
