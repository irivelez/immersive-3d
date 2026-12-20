"""Measure how the sky texture's sun_rotation maps to a direction in the scene.

    blender --background --factory-startup --python studio/scripts/calibrate_sky.py

It renders the bare sky towards +Y, +X, -Y and -X for two rotations and prints where the
sun disc shows up, as an angle from +Y towards +X. look/light.py holds the result as
SKY_ROTATION_SIGN and SKY_ROTATION_OFFSET. Run it again when the Blender pin changes.
"""
import math
import os
import tempfile

import bpy
import numpy

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 4
scene.cycles.use_denoising = False
scene.render.resolution_x = scene.render.resolution_y = 96
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'OPEN_EXR'

world = bpy.data.worlds.new("sky")
scene.world = world
try:
    world.use_nodes = True
except Exception:
    pass
tree = world.node_tree
tree.nodes.clear()
output = tree.nodes.new("ShaderNodeOutputWorld")
background = tree.nodes.new("ShaderNodeBackground")
sky = tree.nodes.new("ShaderNodeTexSky")
for kind in ("MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "NISHITA"):
    try:
        sky.sky_type = kind
        break
    except TypeError:
        continue
sky.sun_disc = True
sky.sun_elevation = math.radians(20.0)
sky.sun_size = math.radians(6.0)
tree.links.new(sky.outputs[0], background.inputs["Color"])
tree.links.new(background.outputs[0], output.inputs["Surface"])

data = bpy.data.cameras.new("probe")
data.sensor_fit = 'HORIZONTAL'
data.sensor_width = 36.0
data.lens = 18.0  # 90 degrees across
camera = bpy.data.objects.new("probe", data)
scene.collection.objects.link(camera)
scene.camera = camera
folder = tempfile.mkdtemp(prefix="ax_sky_")


def find_sun(rotation):
    """Return the azimuth of the brightest pixel, in degrees from +Y towards +X."""
    sky.sun_rotation = math.radians(rotation)
    best = (-1.0, None)
    for azimuth in (0, 90, 180, 270):
        camera.rotation_euler = (math.radians(90.0), 0.0, -math.radians(azimuth))
        path = os.path.join(folder, f"sky_{rotation}_{azimuth}.exr")
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        image = bpy.data.images.load(path)
        width, height = image.size
        pixels = numpy.empty(width * height * image.channels, dtype=numpy.float32)
        image.pixels.foreach_get(pixels)
        luminance = pixels.reshape(height, width, image.channels)[:, :, :3].sum(axis=2)
        row, column = numpy.unravel_index(int(numpy.argmax(luminance)), luminance.shape)
        peak = float(luminance[row, column])
        bpy.data.images.remove(image)
        if peak > best[0]:
            offset = math.degrees(math.atan((column + 0.5) / width * 2.0 - 1.0))
            best = (peak, (azimuth + offset) % 360.0)
    return best[1]


at_0 = find_sun(0.0)
at_30 = find_sun(30.0)
delta = (at_30 - at_0 + 180.0) % 360.0 - 180.0
sign = 1.0 if delta > 0 else -1.0
print(f"SKY sky_type={sky.sky_type} sun at rotation 0: {at_0:.1f} deg from +Y towards +X; "
      f"at rotation 30: {at_30:.1f}; delta {delta:+.1f}")
print(f"SKY rotation = {sign:+.0f} * angle + {(-sign * at_0) % 360.0:.1f} deg  "
      f"(SKY_ROTATION_SIGN = {sign}, SKY_ROTATION_OFFSET = radians({(-sign * at_0) % 360.0:.1f}))")
