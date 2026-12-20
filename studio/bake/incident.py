"""Give Cycles rays that start on a UV receiver an entrance to the hall volume."""
from contextlib import contextmanager

import bpy


@contextmanager
def receiver_boundaries(receivers):
    """Temporarily add inward-facing cavities to the existing scatter box.

    The bake kernel starts at a surface, without a camera's initial volume
    intersection. The tiny offset puts every receiving face on the empty side
    of a boundary. An outgoing ray therefore enters the same medium it later
    exits through the studio box. No surface material or extra visible shell.
    """
    haze = bpy.data.objects["AX_haze"]
    original = haze.data
    vertices = [v.co[:] for v in original.vertices]
    faces = [p.vertices[:] for p in original.polygons]
    bounds = [(min(axis), max(axis)) for axis in zip(*vertices)]
    for obj in receivers:
        # The merged receivers and the studio haze are both in world coordinates.
        offset = len(vertices)
        vertices.extend(tuple(v.co + v.normal * .002) for v in obj.data.vertices)
        for poly in obj.data.polygons:
            if all(a <= x <= b for x, (a, b) in zip(poly.center, bounds)):
                faces.append(tuple(offset + k for k in reversed(poly.vertices[:])))
    boundary = bpy.data.meshes.new("Interior boundaries")
    boundary.from_pydata(vertices, [], faces)
    boundary.materials.append(original.materials[0])
    boundary.update()
    haze.data = boundary
    bpy.context.view_layer.update()
    try:
        yield
    finally:
        haze.data = original
        bpy.data.meshes.remove(boundary)
        bpy.context.view_layer.update()
