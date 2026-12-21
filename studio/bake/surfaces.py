"""Carry studio material inputs through flattening, then sample the Principled sockets.

The bake target and scene are separate from glTF. Only the sampled maps go
over the wire, never the Blender shader graphs or the source photographs.
"""
from contextlib import contextmanager

import bpy
import numpy as np

from alexandria.materials import library, scans


def provenance(slots):
    recipes = library.RECIPES
    records = scans.manifest()
    used = {}
    for mat in slots:
        name = mat.name.removeprefix("AX_")
        ident = recipes.get(name, {}).get("asset")
        if not ident:
            continue
        record = records[ident]
        maps = scans.find(ident)
        if not maps or record["licence"] != "CC0-1.0":
            raise ValueError(f"Missing or unlicensed studio scans for {name}. Fetch the review preset first.")
        used[name] = dict(id=ident, source=record["source_page"], license=record["licence"],
                          resolution=maps["color"].parent.name)
    return used


def _reroute(tree, socket, attribute, output):
    targets = [link.to_socket for link in socket.links]
    if targets:
        node = tree.nodes.new("ShaderNodeAttribute")
        node.attribute_name = attribute
        for target in targets:
            tree.links.new(node.outputs[output], target)


def receiver_material(original):
    """Restore per-instance texture frames on each flattened receiver."""
    mat = original.copy()
    tree = mat.node_tree
    for node in list(tree.nodes):
        if node.type == 'TEX_COORD':
            _reroute(tree, node.outputs["Object"], "source_local", "Vector")
        elif node.type == 'OBJECT_INFO':
            _reroute(tree, node.outputs["Random"], "source_random", "Fac")
    return mat


def attributes(mesh, vertices, faces, tags):
    """Each source has a unique vertex range, even after page clipping."""
    local = np.empty((len(vertices), 3), dtype=np.float32)
    random = np.empty(len(faces), dtype=np.float32)
    blocks = np.empty_like(random)
    # Transform in batches because a column has thousands of face corners.
    xyz = np.asarray(vertices, dtype=np.float32)
    start = 0
    while start < len(faces):
        transform, seed, _ = tags[start]
        end = start
        indices = set()
        while end < len(faces) and tags[end][0] is transform:
            indices.update(faces[end])
            blocks[end] = tags[end][2]
            end += 1
        idx = np.fromiter(indices, dtype=np.int32)
        random[start:end] = seed
        m = np.asarray(transform, dtype=np.float32)
        local[idx] = xyz[idx] @ m[:3, :3].T + m[:3, 3]
        start = end
    mesh.attributes.new("source_local", 'FLOAT_VECTOR', 'POINT').data.foreach_set("vector", local.ravel())
    mesh.attributes.new("source_random", 'FLOAT', 'FACE').data.foreach_set("value", random)
    mesh.attributes.new("ax_random", 'FLOAT', 'FACE').data.foreach_set("value", blocks)


def _connect(tree, source, target):
    if source.is_linked:
        tree.links.new(source.links[0].from_socket, target)
    else:
        target.default_value = source.default_value


@contextmanager
def material_output(slots, factors):
    """Read final colour (including weathering) or roughness and metallic via emission."""
    restore = []
    try:
        for mat in slots:
            tree = mat.node_tree
            output = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
            surface = output.inputs["Surface"]
            previous = surface.links[0].from_socket
            bsdf = previous.node
            if bsdf.type != 'BSDF_PRINCIPLED':
                raise ValueError(f"{mat.name} does not use a single Principled surface")
            emit = tree.nodes.new("ShaderNodeEmission")
            temporary = [emit]
            restore.append((tree, previous, surface, temporary))
            if factors:
                combine = tree.nodes.new("ShaderNodeCombineXYZ")
                temporary.append(combine)
                _connect(tree, bsdf.inputs["Roughness"], combine.inputs[0])
                _connect(tree, bsdf.inputs["Metallic"], combine.inputs[1])
                combine.inputs[2].default_value = 1.  # chart coverage
                tree.links.new(combine.outputs[0], emit.inputs["Color"])
            else:
                _connect(tree, bsdf.inputs["Base Color"], emit.inputs["Color"])
            tree.links.new(emit.outputs[0], surface)
        yield
    finally:
        for tree, previous, surface, nodes in restore:
            tree.links.new(previous, surface)
            for node in nodes:
                tree.nodes.remove(node)
