"""Sun, sky and air.

The sun is the sky texture's own disc, so its colour and strength follow its elevation
the way the real sun's do. Interiors get the air that makes shafts visible: one box of
thin, forward-scattering haze.
"""
import math

import bpy

from .. import lib, materials
from ..config import D, stations

# The sky texture places its sun by a rotation about the zenith. Measured on Blender 5.2
# with studio/scripts/calibrate_sky.py: rotation = SIGN * (angle from +Y towards +X) + OFFSET.
SKY_ROTATION_SIGN = 1.0
SKY_ROTATION_OFFSET = 0.0


def sun_of(shot):
    """A shot names a sun in dimensions.json or gives its own elevation and azimuth."""
    sun = shot.sun
    return D.sun[sun] if isinstance(sun, str) else sun


def apply(ctx):
    scene = bpy.context.scene
    shot = ctx.shot
    sun = sun_of(shot)
    to_sun = lib.sun_vector(sun.elevation, sun.azimuth, D.site.hall_axis_azimuth)
    ctx.to_sun = to_sun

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
    air = shot.get("air", {})
    sky.sun_disc = True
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

    groups = set(ctx.groups)
    if ctx.preset.volumes and not ctx.clay and shot.get("haze", 0.0) > 0.0:
        haze(ctx, interior="hall" in groups and shot.get("haze_where", "hall") == "hall")
    if "hall" in groups and shot.get("portals", True):
        portals()


def haze(ctx, interior):
    """A box of thin air. Inside the hall it fills the room; outside it lies over the site."""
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
    tree.nodes.clear()
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    scatter = tree.nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Density"].default_value = shot.haze
    scatter.inputs["Anisotropy"].default_value = shot.get("haze_anisotropy", 0.55)
    scatter.inputs["Color"].default_value = (*shot.get("haze_colour", (0.92, 0.90, 0.86)), 1.0)
    tree.links.new(scatter.outputs[0], output.inputs["Volume"])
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
