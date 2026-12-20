"""Small helpers shared by every module. Keep this file stable: all modules import it."""
import math

import bmesh
import bpy
from mathutils import Vector


def reset():
    """Start from an empty file in metres."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    return scene


def collection(name, parent=None):
    """Get or create a collection linked under `parent` (default: the scene root)."""
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(coll)
    return coll


def add(name, data, coll, loc=(0.0, 0.0, 0.0), rot=(0.0, 0.0, 0.0), scale=(1.0, 1.0, 1.0)):
    """Create an object for `data` (a mesh, light, camera or None) and link it into `coll`.

    Objects that share one mesh are instances: Cycles stores the geometry once.
    """
    if isinstance(coll, str):
        coll = collection(coll)
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scale
    coll.objects.link(obj)
    return obj


def finish(bm, name, material=None, smooth_angle=None):
    """Turn a bmesh into a mesh datablock. `smooth_angle` in degrees shades smooth below it."""
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth_angle is not None and len(mesh.polygons):
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        try:
            mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
        except Exception:
            pass
    if material is not None:
        mesh.materials.append(material)
    mesh.update()
    return mesh


class Boxes:
    """Collect axis-aligned boxes into one mesh. Handy for blockouts and masonry masses."""

    _FACES = ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))

    def __init__(self):
        self.bm = bmesh.new()

    def add(self, x0, x1, y0, y1, z0, z1):
        x0, x1 = sorted((x0, x1))
        y0, y1 = sorted((y0, y1))
        z0, z1 = sorted((z0, z1))
        v = [self.bm.verts.new(p) for p in (
            (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
            (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
        for face in self._FACES:
            self.bm.faces.new([v[i] for i in face])
        return self

    def mesh(self, name, material=None):
        return finish(self.bm, name, material)


def lathe(name, profile, segments=48, material=None, smooth_angle=35.0):
    """Revolve `profile`, a list of (radius, z) from bottom to top, around the Z axis."""
    bm = bmesh.new()
    rings = []
    for radius, z in profile:
        rings.append([bm.verts.new((radius * math.cos(2 * math.pi * i / segments),
                                    radius * math.sin(2 * math.pi * i / segments), z))
                      for i in range(segments)])
    for low, high in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return finish(bm, name, material, smooth_angle)


def look_at(obj, target):
    """Aim an object's -Z axis (cameras and lights look along it) at a point, keeping +Y up."""
    direction = Vector(target) - Vector(obj.location)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def sun_vector(elevation, azimuth, axis_azimuth):
    """Unit vector that points at the sun, in the hall frame.

    `azimuth` is compass (clockwise from north), `axis_azimuth` is the compass
    azimuth of hall +Y, all in degrees.
    """
    theta = math.radians(azimuth - axis_azimuth)
    el = math.radians(elevation)
    return Vector((math.sin(theta) * math.cos(el), math.cos(theta) * math.cos(el), math.sin(el)))


def stats():
    """Object and triangle counts of what will render, instances included."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    counted = {}
    objects = triangles = 0
    for inst in depsgraph.object_instances:
        obj = inst.object
        if obj.type != 'MESH' or obj.data is None:
            continue
        objects += 1
        key = obj.data.as_pointer()
        if key not in counted:
            obj.data.calc_loop_triangles()
            counted[key] = len(obj.data.loop_triangles)
        triangles += counted[key]
    return objects, triangles
