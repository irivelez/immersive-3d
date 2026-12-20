"""The camera of a shot: a full-frame stills camera placed where a person could stand."""
import math

import bpy
from mathutils import Vector

from .. import lib


def apply(ctx):
    spec = ctx.shot.camera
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
