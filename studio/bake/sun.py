"""Separate the studio sun from sky and bounced light for the atmosphere bake."""
from contextlib import contextmanager
import math
from pathlib import Path
import tempfile

import numpy as np


@contextmanager
def probe_lighting(sc, component):
    """Keep sun bounce, but exclude the direct beam from diffuse sky probes."""
    if component == "INDIRECT":
        yield
        return
    if component != "DIRECT":
        raise ValueError(f"Unexpected probe pass: {component}")
    sky = next(node for node in sc.world.node_tree.nodes if node.type == 'TEX_SKY')
    lamp = sc.objects.get("AX_sun")
    hidden = lamp.hide_render if lamp else None
    disc = sky.sun_disc
    try:
        sky.sun_disc = False
        if lamp:
            lamp.hide_render = True
        yield
    finally:
        if lamp:
            lamp.hide_render = hidden
        sky.sun_disc = disc


def _lamp_reading(lamp, sky, sun):
    """A SUN lamp's strength is independent of the sky background."""
    if not lamp or lamp.hide_render:
        if not sky.sun_disc:
            raise ValueError("No active studio sun")
        return None
    if sky.sun_disc or lamp.type != 'LIGHT' or lamp.data.type != 'SUN':
        raise ValueError("Expected one active studio sun")
    axis = lamp.matrix_world.to_3x3().col[2].normalized()
    if axis.dot(sun) < .99999:
        raise ValueError("Lamp direction disagrees with the studio sun vector")
    irradiance = [lamp.data.energy * c for c in lamp.data.color]
    return {"irradiance": irradiance, "angularDiameter": lamp.data.angle}


def _render(sc, path, width, height, depth):
    """Read the linear file back, bypassing the display transform and exposure."""
    import bpy

    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.image_settings.color_depth = depth
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(str(path), check_existing=False)
    try:
        pixels = np.empty(width * height * image.channels, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        rgb = pixels.reshape(height, width, image.channels)[:, :, :3]
        if not np.isfinite(rgb).all() or rgb.max() <= 0:
            raise ValueError(f"Invalid sky render {path.name}")
        return rgb
    finally:
        bpy.data.images.remove(image)


def _orientation(sun, disc):
    # Blender Image.pixels and r187 EXRLoader both start at the bottom left.
    # Check an actual sun pixel against the browser's longitude and latitude.
    height, width = disc.shape[:2]
    row, col = np.unravel_index(disc.sum(axis=2).argmax(), (height, width))
    azimuth = ((col + .5) / width - .5) * math.tau
    elevation = ((row + .5) / height - .5) * math.pi
    direction = (math.sin(azimuth) * math.cos(elevation),
                 math.cos(azimuth) * math.cos(elevation), math.sin(elevation))
    error = math.degrees(math.acos(np.clip(np.dot(direction, tuple(sun)), -1., 1.)))
    print(f"[bay] sky disc at ({col}, {row}) bottom-up, direction error {error:.2f} degrees")
    if error > 2.0:
        raise ValueError("Sky orientation disagrees with the studio sun vector")


def _integrate(disc, sensor_width, focal_length):
    # The perspective image samples x,y on a plane one metre ahead. The solid
    # angle of a pixel is dx dy / r^3. Project onto a plane normal to the sun
    # with another factor of 1/r. Include partially covered edge pixels.
    n = disc.shape[0]
    pitch = sensor_width / focal_length / n
    squared = ((np.arange(n) + .5 - n / 2) * pitch) ** 2
    projected = (pitch / (1 + squared[:, None] + squared[None, :])) ** 2
    irradiance = (disc * projected[:, :, None]).sum(axis=(0, 1))
    if not np.isfinite(irradiance).all() or irradiance.min() <= 0:
        raise ValueError("No solar disc in the telephoto measurement")
    return irradiance.tolist()


def write_sky(sc, out, sun):
    """Write sky.exr and return the disc's direct normal irradiance in scene units.

    Consumes the assembled scene after the last geometry pass. With WebGL
    direction d, use u = .5 + atan(d.x, -d.z)/tau and v = .5 + asin(d.y)/pi.
    """
    import bpy

    sky = next(node for node in sc.world.node_tree.nodes if node.type == 'TEX_SKY')
    diameter = sky.sun_size
    reading = _lamp_reading(sc.objects.get("AX_sun"), sky, sun)
    for obj in sc.objects:
        obj.hide_render = True
    data = bpy.data.cameras.new("Sky meter")
    camera = bpy.data.objects.new("Sky meter", data)
    sc.collection.objects.link(camera)
    sc.camera = camera
    sc.cycles.samples = 16
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.use_denoising = False
    sc.cycles.sample_clamp_direct = 0
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    settings = sc.render.image_settings
    settings.file_format = 'OPEN_EXR'
    settings.color_mode = 'RGB'
    settings.exr_codec = 'ZIP'

    data.type = 'PANO'
    data.panorama_type = 'EQUIRECTANGULAR'
    camera.rotation_euler = (math.pi / 2, 0, 0)
    sky.sun_disc = False
    sky_rgb = _render(sc, out / "sky.exr", 512, 256, '16')
    if reading is not None:
        print(f"[bay] AX_sun normal RGB irradiance {reading['irradiance']}", flush=True)
        return reading
    with tempfile.TemporaryDirectory(prefix="ax_solar_") as directory:
        tmp = Path(directory)
        # A sub-degree solar disc can exceed half-float range by orders of
        # magnitude. Never bake that peak into the bilinearly filtered sky.
        sky.sun_disc = True
        _orientation(sun, _render(sc, tmp / "orientation.exr", 512, 256, '32') - sky_rgb)
        data.type = 'PERSP'
        data.sensor_fit = 'HORIZONTAL'
        data.sensor_width = 36.0
        data.lens = data.sensor_width / (2 * math.tan(.75 * diameter))
        camera.rotation_euler = sun.to_track_quat('-Z', 'Y').to_euler()
        bright = _render(sc, tmp / "disc.exr", 192, 192, '32')
        sky.sun_disc = False
        background = _render(sc, tmp / "background.exr", 192, 192, '32')
        sky.sun_disc = True
        irradiance = _integrate(bright - background, data.sensor_width, data.lens)
    print(f"[bay] direct normal RGB irradiance {irradiance}", flush=True)
    return {"irradiance": irradiance, "angularDiameter": diameter}
