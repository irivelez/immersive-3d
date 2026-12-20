"""Geometry-nodes instancing: one object holds many instances of a few source meshes.

A point cloud (a mesh of loose vertices) carries per-point attributes: `variant` (which
source object), `rot` (Euler XYZ, radians) and `scale`. A small node tree instances the
children of a source collection on those points. The instances are never realised, so
Cycles stores each source mesh once however many times it appears.
"""
import bpy
import numpy as np

from .. import lib

SOURCE_ROOT = "props_sources"


def source_collection(name):
    """A collection for instance sources, kept out of the render (excluded from the view layer)."""
    root = lib.collection(SOURCE_ROOT)
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        root.children.link(coll)
    for layer_coll in bpy.context.view_layer.layer_collection.children:
        if layer_coll.collection == root:
            layer_coll.exclude = True
    return coll


def add_sources(coll, meshes, prefix):
    """Put one object per mesh into `coll`. Collection Info sorts children by name, so
    zero-padded names keep `variant` indices equal to list positions."""
    objects = []
    for i, mesh in enumerate(meshes):
        obj = bpy.data.objects.new(f"{prefix}_{i:03d}", mesh)
        coll.objects.link(obj)
        objects.append(obj)
    return objects


def _node_group(coll):
    name = f"AX_scatter_{coll.name}"
    group = bpy.data.node_groups.get(name)
    if group is not None:
        return group
    group = bpy.data.node_groups.new(name, "GeometryNodeTree")
    group.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    nodes, links = group.nodes, group.links
    gin = nodes.new("NodeGroupInput")
    gout = nodes.new("NodeGroupOutput")
    info = nodes.new("GeometryNodeCollectionInfo")
    info.inputs["Collection"].default_value = coll
    info.inputs["Separate Children"].default_value = True
    info.inputs["Reset Children"].default_value = True
    try:
        info.transform_space = "ORIGINAL"
    except Exception:
        pass
    place = nodes.new("GeometryNodeInstanceOnPoints")
    place.inputs["Pick Instance"].default_value = True

    def attribute(attr, kind):
        node = nodes.new("GeometryNodeInputNamedAttribute")
        node.data_type = kind
        node.inputs["Name"].default_value = attr
        return node.outputs[0]

    links.new(gin.outputs[0], place.inputs["Points"])
    links.new(info.outputs[0], place.inputs["Instance"])
    links.new(attribute("variant", "INT"), place.inputs["Instance Index"])
    links.new(attribute("rot", "FLOAT_VECTOR"), place.inputs["Rotation"])
    links.new(attribute("scale", "FLOAT_VECTOR"), place.inputs["Scale"])
    links.new(place.outputs[0], gout.inputs[0])
    return group


def instance(name, parent, source, positions, rotations, scales, variants):
    """Instance the children of `source` on points. Arrays are (n, 3), (n, 3), (n, 3), (n,)."""
    positions = np.asarray(positions, dtype=np.float32).reshape(-1, 3)
    n = len(positions)
    mesh = bpy.data.meshes.new(name)
    if n:
        mesh.vertices.add(n)
        mesh.vertices.foreach_set("co", positions.ravel())
        for attr, kind, field, values in (
                ("variant", "INT", "value", np.asarray(variants, dtype=np.int32).ravel()),
                ("rot", "FLOAT_VECTOR", "vector", np.asarray(rotations, dtype=np.float32).ravel()),
                ("scale", "FLOAT_VECTOR", "vector", np.asarray(scales, dtype=np.float32).ravel())):
            data = mesh.attributes.new(attr, kind, "POINT")
            data.data.foreach_set(field, values)
    mesh.update()
    obj = lib.add(name, mesh, parent)
    modifier = obj.modifiers.new("scatter", "NODES")
    modifier.node_group = _node_group(source)
    return obj
