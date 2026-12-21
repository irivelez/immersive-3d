"""Carry studio material inputs through flattening, then sample the Principled sockets.

The bake target and scene are separate from glTF. Only the sampled maps go
over the wire, never the Blender shader graphs or the source photographs.
"""
from contextlib import contextmanager

import bpy
import numpy as np

from alexandria.materials import library, scans
from alexandria.materials.nodes import G
from projection import box_uv, box_weights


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


class _Receiver(G):
    """Append to a copy of the recipe, leaving the studio's graph intact."""

    def __init__(self, tree):
        self.tree, self.nodes, self.links = tree, tree.nodes, tree.links
        self.count = len(self.nodes)
        self._cache = {}

    def reroute(self, socket, make):
        targets = [link.to_socket for link in socket.links]
        if targets:
            value = make()
            for target in targets:
                self.links.new(value, target)

    def attribute(self, name, output="Vector"):
        return self.node("ShaderNodeAttribute", attribute_name=name).outputs[output]

    def transform(self, vector, frame):
        xyz = [self.vmath('DOT_PRODUCT', self.attribute(frame + axis), vector) for axis in "xyz"]
        return self.vmath('NORMALIZE', self.join(*xyz))

    def local_normal(self):
        return self.once("local_n", lambda: self.transform(self.normal(), "source_n_"))

    def box(self, node):
        if node.outputs["Alpha"].is_linked or node.extension != 'REPEAT' or node.interpolation != 'Linear':
            raise ValueError("Expected a repeating, linear studio scan with unused alpha")
        vector = node.inputs["Vector"].links[0].from_socket
        normal = self.once("axes", lambda: self.split(self.local_normal()))
        blend = node.projection_blend
        weights = self.once(("weights", blend), lambda: box_weights(self, normal, blend))
        uv = self.once(("uv", vector.as_pointer()), lambda: [
            self.join(u, v, 0.) for u, v in box_uv(self, normal, self.split(vector))])
        x, y, z = [self.vscale(self.image(node.image, pos, box=None), weight)
                   for pos, weight in zip(uv, weights)]
        # Preserve Color -> Value luminance conversion in the studio recipes.
        color = self.node("ShaderNodeCombineColor", mode='RGB')
        for i, s in enumerate(self.split(self.vadd(self.vadd(x, y), z))):
            self.put(color.inputs[i], s)
        return color.outputs[0]


def receiver_material(original):
    """Restore per-instance texture frames on each flattened receiver."""
    mat = original.copy()
    tree = mat.node_tree
    g = _Receiver(tree)
    for node in list(tree.nodes):
        if node.type == 'TEX_COORD':
            g.reroute(node.outputs["Object"], lambda: g.attribute("source_local"))
            g.reroute(node.outputs["Normal"], g.local_normal)
        elif node.type == 'OBJECT_INFO':
            g.reroute(node.outputs["Random"], lambda: g.attribute("source_random", "Fac"))
        elif node.type == 'TEX_IMAGE' and node.projection == 'BOX':
            g.reroute(node.outputs["Color"], lambda: g.box(node))
            tree.nodes.remove(node)
        elif (node.bl_idname == "ShaderNodeVectorTransform" and node.vector_type == 'NORMAL'
              and node.convert_from == 'OBJECT' and node.convert_to == 'WORLD'):
            g.reroute(node.outputs[0], lambda: g.transform(node.inputs[0].links[0].from_socket, "world_n_"))
    return mat


def attributes(mesh, vertices, faces, tags):
    """Each source has a unique vertex range, even after page clipping."""
    local = np.empty((len(vertices), 3), dtype=np.float32)
    frames = np.empty((2, 3, len(faces), 3), dtype=np.float32)
    random = np.empty(len(faces), dtype=np.float32)
    blocks = np.empty_like(random)
    # Transform in batches because a column has thousands of face corners.
    xyz = np.asarray(vertices, dtype=np.float32)
    start = 0
    while start < len(faces):
        transform, seed = tags[start][:2]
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
        # m maps world points into the original object. Normals use the
        # inverse transpose, also for mirrored and non-uniform transforms.
        frames[0, :, start:end] = np.linalg.inv(m[:3, :3]).T[:, None, :]
        frames[1, :, start:end] = m[:3, :3].T[:, None, :]
        start = end
    for frame, rows in zip(("source_n_", "world_n_"), frames):
        for axis, vectors in zip("xyz", rows):
            mesh.attributes.new(frame + axis, 'FLOAT_VECTOR', 'FACE').data.foreach_set("vector", vectors.ravel())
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
