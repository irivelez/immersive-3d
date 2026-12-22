"""The camera of a shot: a full-frame stills camera placed where a person could stand."""
import math

import bpy
from mathutils import Vector

from .. import lib


def apply(ctx):
    spec = ctx.shot.camera
    if spec.get("projection") == "equirect":
        return panorama(spec)
    data = bpy.data.cameras.new("AX_camera")
    data.sensor_fit = 'HORIZONTAL'
    data.sensor_width = 36.0
    data.lens = spec.focal
    data.clip_start = 0.05
    data.clip_end = 30000.0
    data.shift_x = spec.get("shift_x", 0.0)
    data.shift_y = spec.get("shift_y", 0.0)
    camera = lib.add("AX_camera", data, "look", loc=spec.pos)
    lib.look_at(camera, spec.look_at)
    if spec.get("roll"):
        camera.rotation_euler.rotate_axis('Z', math.radians(spec.roll))
    fstop = spec.get("fstop")
    if fstop:
        data.dof.use_dof = True
        data.dof.aperture_fstop = fstop
        data.dof.aperture_blades = 9
        data.dof.focus_distance = spec.get("focus") or (Vector(spec.look_at) - Vector(spec.pos)).length
    bpy.context.scene.camera = camera
    return camera


def panorama(spec):
    """A full sphere (equirectangular) from the eye, kept level: the middle of the image
    looks along look_at's compass direction and its horizon is the image's middle row.
    The frame should be twice as wide as it is high (studio/scripts/tour.py sets it)."""
    data = bpy.data.cameras.new("AX_camera")
    data.type = 'PANO'
    for owner in (data, getattr(data, "cycles", None)):   # moved from cycles to the camera in 4.x
        try:
            owner.panorama_type = 'EQUIRECTANGULAR'
            break
        except (AttributeError, TypeError):
            continue
    data.clip_start = 0.05
    data.clip_end = 30000.0
    camera = lib.add("AX_camera", data, "look", loc=spec.pos)
    pos, target = Vector(spec.pos), Vector(spec.look_at)
    lib.look_at(camera, (target.x, target.y, pos.z))
    bpy.context.scene.camera = camera
    return camera
