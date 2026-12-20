"""Measure the sun of the sky texture, so a sun lamp can stand in for its disc.

    blender --background --factory-startup --python studio/scripts/calibrate_sun.py -- --out sun_table.json

Volumes are far cleaner when the sun is a lamp than when it is a tiny bright spot of the
world. This renders an upward-facing white Lambertian plane under the bare sky texture with
its sun disc on and then off, for a range of elevations. The difference is the disc's
irradiance: E = pi * dL / sin(elevation), per channel. look/light.py reads the table and
gives the lamp that colour and strength, so the lamp matches the sky's own sun.
Run it again when the Blender pin or the sky model changes.
"""
import argparse
import json
import math
import os
import sys
import tempfile

import bpy
import numpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--out", required=True)
parser.add_argument("--samples", type=int, default=1024)
args = parser.parse_args(argv)

ELEVATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 31, 34, 37, 40,
              43, 46, 50, 54, 57, 60, 62, 64, 67, 70, 75, 80, 85, 90]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
device = "CPU"
for kind in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = kind
        prefs.refresh_devices()
    except Exception:
        continue
    if any(d.type == kind for d in prefs.devices):
        for d in prefs.devices:
            d.use = d.type == kind
        device = "GPU"
        break
scene.cycles.device = device
scene.cycles.samples = args.samples
scene.cycles.use_adaptive_sampling = False
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.render.resolution_x = scene.render.resolution_y = 4
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_depth = '32'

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
model = None
for kind in ("MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "NISHITA"):
    try:
        sky.sky_type = kind
        model = kind
        break
    except TypeError:
        continue
sky.sun_size = math.radians(0.545)
sky.sun_intensity = 1.0
sky.sun_rotation = 0.0
tree.links.new(sky.outputs[0], background.inputs["Color"])
tree.links.new(background.outputs[0], output.inputs["Surface"])

mesh = bpy.data.meshes.new("plane")
mesh.from_pydata([(-50, -50, 0), (50, -50, 0), (50, 50, 0), (-50, 50, 0)], [], [(0, 1, 2, 3)])
plane = bpy.data.objects.new("plane", mesh)
scene.collection.objects.link(plane)
material = bpy.data.materials.new("white")
try:
    material.use_nodes = True
except Exception:
    pass
nodes = material.node_tree.nodes
nodes.clear()
diffuse = nodes.new("ShaderNodeBsdfDiffuse")
diffuse.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
out_node = nodes.new("ShaderNodeOutputMaterial")
material.node_tree.links.new(diffuse.outputs[0], out_node.inputs["Surface"])
mesh.materials.append(material)

data = bpy.data.cameras.new("probe")
data.type = 'ORTHO'
data.ortho_scale = 1.0
camera = bpy.data.objects.new("probe", data)
camera.location = (0.0, 0.0, 1.0)
scene.collection.objects.link(camera)
scene.camera = camera
folder = tempfile.mkdtemp(prefix="ax_sun_")


def measure(name):
    path = os.path.join(folder, name + ".exr")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(path)
    pixels = numpy.empty(image.size[0] * image.size[1] * image.channels, dtype=numpy.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1, image.channels)[:, :3].astype(numpy.float64).mean(axis=0)
    bpy.data.images.remove(image)
    return rgb


rows = []
for elevation in ELEVATIONS:
    sky.sun_elevation = math.radians(elevation)
    sky.sun_disc = True
    lit = measure(f"on_{elevation}")
    sky.sun_disc = False
    shade = measure(f"off_{elevation}")
    irradiance = math.pi * (lit - shade) / math.sin(math.radians(elevation))
    sky_only = math.pi * shade  # irradiance of the sky dome alone on a horizontal plane
    rows.append([elevation, *[round(float(v), 5) for v in irradiance], *[round(float(v), 5) for v in sky_only]])
    print(f"[sun] {elevation:5.1f} deg  sun {irradiance.round(3)}  sky on the ground {sky_only.round(3)}")

table = {
    "_doc": "Irradiance of the sky texture's sun disc on a surface facing the sun, per linear "
            "channel, and of the sky dome alone on a horizontal plane, by sun elevation in "
            "degrees. Measured by studio/scripts/calibrate_sun.py.",
    "blender": bpy.app.version_string,
    "sky_type": model,
    "sun_size_deg": 0.545,
    "air": {"air": 1.0, "dust": 1.0, "ozone": 1.0},
    "columns": ["elevation", "sun_r", "sun_g", "sun_b", "sky_r", "sky_g", "sky_b"],
    "rows": rows,
}
with open(args.out, "w") as handle:
    json.dump(table, handle, indent=1)
print(f"[sun] wrote {args.out} on {device}")
