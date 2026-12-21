"""Sun, sky and air.

The sky is Blender's physical sky texture. The sun is a sun lamp that stands in for the
sky's own disc: same direction, same angular size, and the colour and strength measured
from the disc (`sun_table.json`, made by studio/scripts/calibrate_sun.py). A lamp is
sampled exactly, so shafts through haze come out clean where a tiny bright spot in the
world would stay noisy. Interiors get air that makes the shafts visible: a box of thin,
uneven, slightly forward-scattering haze, a little denser near the floor.
"""
import json
import math
import pathlib

import bpy

from .. import lib
from ..config import D, stations

# The sky texture places its sun by a rotation about the zenith. Measured on Blender 5.2
# with studio/scripts/calibrate_sky.py: rotation = SIGN * (angle from +Y towards +X) + OFFSET.
SKY_ROTATION_SIGN = 1.0
SKY_ROTATION_OFFSET = 0.0
SUN_TABLE = json.loads((pathlib.Path(__file__).parent / "sun_table.json").read_text())


def sun_of(shot):
    """A shot names a sun in dimensions.json or gives its own elevation and azimuth."""
    sun = shot.sun
    return D.sun[sun] if isinstance(sun, str) else sun


def sun_irradiance(elevation):
    """Linear RGB irradiance of the sky's sun disc at this elevation, from the table."""
    rows = SUN_TABLE["rows"]
    elevation = min(max(elevation, rows[0][0]), rows[-1][0])
    for low, high in zip(rows, rows[1:]):
        if low[0] <= elevation <= high[0]:
            t = (elevation - low[0]) / (high[0] - low[0])
            return [low[i] + t * (high[i] - low[i]) for i in (1, 2, 3)]
    return rows[-1][1:4]


def apply(ctx):
    scene = bpy.context.scene
    shot = ctx.shot
    sun = sun_of(shot)
    to_sun = lib.sun_vector(sun.elevation, sun.azimuth, D.site.hall_axis_azimuth)
    ctx.to_sun = to_sun
    air = shot.get("air", {})
    use_lamp = shot.get("sun_lamp", True)

    world = bpy.data.worlds.new("AX_world")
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
    sky.sun_disc = not use_lamp
    sky.sun_elevation = math.radians(sun.elevation)
    sky.sun_rotation = (SKY_ROTATION_SIGN * math.atan2(to_sun.x, to_sun.y) + SKY_ROTATION_OFFSET) % (2 * math.pi)
    sky.sun_size = math.radians(air.get("sun_size", 0.545))
    sky.sun_intensity = air.get("sun_intensity", 1.0)
    for prop, key, default in (("air_density", "air", 1.0), ("aerosol_density", "dust", 1.0),
                               ("dust_density", "dust", 1.0), ("ozone_density", "ozone", 1.0)):
        if hasattr(sky, prop):
            setattr(sky, prop, air.get(key, default))
    background.inputs["Strength"].default_value = air.get("sky_strength", 1.0)
    tree.links.new(sky.outputs[0], background.inputs["Color"])
    tree.links.new(background.outputs[0], output.inputs["Surface"])
    if shot.get("sky"):                    # a photographed sky for the camera (look/sky.py)
        from . import sky as photo_sky
        try:
            photo_sky.apply(ctx, tree, sky, background, output, to_sun)
        except Exception as error:         # never lose a render to a download
            tree.links.new(background.outputs[0], output.inputs["Surface"])
            print(f"[sky] warning: {error}; the camera sees the physical sky")

    if use_lamp:
        if any(air.get(key, 1.0) != 1.0 for key in ("air", "dust", "ozone")):
            print("[light] the sun table was measured for default air; the lamp may not match this sky")
        rgb = sun_irradiance(sun.elevation)
        strength = max(rgb)
        lamp = bpy.data.lights.new("AX_sun", 'SUN')
        lamp.energy = strength * air.get("sun_intensity", 1.0) * shot.get("sun_strength", 1.0)
        lamp.color = [c / strength for c in rgb]
        lamp.angle = math.radians(air.get("sun_size", 0.545))
        rotation = to_sun.to_track_quat('Z', 'Y').to_euler()  # the lamp shines along its -Z
        lib.add("AX_sun", lamp, "look", rot=tuple(rotation))
        print(f"[light] sun lamp {lamp.energy:.1f} W/m2, colour {[round(c, 3) for c in lamp.color]}")

    groups = set(ctx.groups)
    if ctx.preset.volumes and not ctx.clay and shot.get("haze", 0.0) > 0.0:
        haze(ctx, interior="hall" in groups and shot.get("haze_where", "hall") == "hall")
    if "hall" in groups and shot.get("portals", True):
        portals()


def haze(ctx, interior):
    """A box of thin air. Inside the hall it fills the room; outside it lies over the site.

    Indoors the density varies by about a third over 5 to 15 m and thins by a quarter from
    the floor to the ceiling, the way dust hangs in still air: shafts then look alive
    rather than drawn with a ruler.
    """
    shot = ctx.shot
    hall = D.hall
    if interior:
        reach = hall.nave_width / 2 + hall.aisle_width + hall.wall_thickness * 0.5
        top = hall.ceiling.clear_height + hall.ceiling.beam_depth + 0.2
        bounds = (-reach, reach, -hall.wall_thickness * 0.5, hall.length + hall.wall_thickness * 0.5, 0.0, top)
    else:
        at = stations()
        bounds = (-9000.0, 9000.0, at.quay - 12000.0, hall.length + 3000.0, D.site.sea_level, 400.0)
    mesh = lib.Boxes().add(*bounds).mesh("AX_haze")
    material = bpy.data.materials.new("AX_haze")
    try:
        material.use_nodes = True
    except Exception:
        pass
    tree = material.node_tree
    nodes, links = tree.nodes, tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    scatter = nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Anisotropy"].default_value = shot.get("haze_anisotropy", 0.35)
    scatter.inputs["Color"].default_value = (*shot.get("haze_colour", (0.93, 0.90, 0.85)), 1.0)
    density = shot.haze
    variation = shot.get("haze_variation", 0.35 if interior else 0.0)
    if variation > 0.0:
        coords = nodes.new("ShaderNodeTexCoord")
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = shot.get("haze_scale", 0.11)
        noise.inputs["Detail"].default_value = 3.0
        noise.inputs["Roughness"].default_value = 0.55
        links.new(coords.outputs["Object"], noise.inputs["Vector"])
        # noise is about 0.5 +/- 0.15: stretch it to 1 +/- variation
        spread = nodes.new("ShaderNodeMapRange")
        spread.inputs["From Min"].default_value = 0.3
        spread.inputs["From Max"].default_value = 0.7
        spread.inputs["To Min"].default_value = 1.0 - variation
        spread.inputs["To Max"].default_value = 1.0 + variation
        links.new(noise.outputs["Fac"], spread.inputs["Value"])
        split = nodes.new("ShaderNodeSeparateXYZ")
        links.new(coords.outputs["Object"], split.inputs[0])
        fall = nodes.new("ShaderNodeMapRange")
        fall.inputs["From Min"].default_value = 0.0
        fall.inputs["From Max"].default_value = hall.ceiling.clear_height if interior else 400.0
        fall.inputs["To Min"].default_value = density
        fall.inputs["To Max"].default_value = density * (1.0 - shot.get("haze_falloff", 0.25))
        links.new(split.outputs["Z"], fall.inputs["Value"])
        product = nodes.new("ShaderNodeMath")
        product.operation = 'MULTIPLY'
        product.use_clamp = False
        links.new(spread.outputs["Result"], product.inputs[0])
        links.new(fall.outputs["Result"], product.inputs[1])
        links.new(product.outputs[0], scatter.inputs["Density"])
    else:
        scatter.inputs["Density"].default_value = density
    links.new(scatter.outputs[0], output.inputs["Volume"])
    mesh.materials.append(material)
    obj = lib.add("AX_haze", mesh, "look")
    obj.display_type = 'WIRE'
    return obj


def portals():
    """Tell Cycles where daylight enters the hall, which cleans up the sky light indoors."""
    hall = D.hall
    clerestory = hall.clerestory
    coll = lib.collection("look")

    def portal(name, loc, rot, width, height):
        light = bpy.data.lights.new(name, 'AREA')
        light.shape = 'RECTANGLE'
        light.size = width
        light.size_y = height
        light.cycles.is_portal = True
        lib.add(name, light, coll, loc=loc, rot=rot)

    half_pi = math.pi / 2
    z = (clerestory.sill + clerestory.head) / 2
    height = clerestory.head - clerestory.sill
    for side, sign in (("L", -1), ("R", 1)):
        x = sign * (hall.nave_width / 2 - clerestory.pier_depth / 2 - 0.05)
        for k in range(hall.bays):
            # an area light shines along its local -Z; turn it to face into the nave
            portal(f"portal_{side}{k:02d}", (x, (k + 0.5) * hall.bay, z),
                   (0.0, sign * half_pi, 0.0), height, clerestory.opening_width)
    far = hall.far_end
    portal("portal_far", (0.0, hall.length - 0.05, (far.window_sill + far.window_head) / 2),
           (-half_pi, 0.0, 0.0), far.window_width, far.window_head - far.window_sill)
    door = hall.entrance
    portal("portal_door", (0.0, 0.05, door.door_height / 2), (half_pi, 0.0, 0.0),
           door.door_width, door.door_height)
