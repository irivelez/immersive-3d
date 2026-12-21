"""Bound the cost of the repeated hall kit before flattening it into UV receivers."""
from contextlib import contextmanager


@contextmanager
def adapt(hall, focus, detail):
    """Use the studio's own lower-detail kit outside the two hero column pairs.

    Run *after* the shot meter. Restore every source on exit, including when
    extraction fails, so the original review scene remains available to Cycles.
    """
    if not detail:
        yield
        return

    import bpy
    from alexandria.kit import orders
    from alexandria.spaces import hall_shell

    layers = bpy.context.view_layer
    nave = bpy.data.collections["hall_nave"]
    shell = bpy.data.collections["hall_shell"]
    column = orders.column_mesh(hall.column, "ionic", detail=0)
    panel = hall_shell.balustrade_panel(hall.bay / 4, detail=0)
    saved = {}
    try:
        for obj in nave.objects:
            if not obj.name.startswith("column_"):
                continue
            station = round(obj.location.y / hall.bay)
            if station not in (1, focus):
                saved[obj] = obj.data
                obj.data = column
        for obj in shell.objects:
            if not obj.name.startswith("balustrade_") or obj.name.startswith("balustrade_post_"):
                continue
            centre = (obj.location.y / hall.bay) + .125
            if abs(centre - 1) > .5 and (not focus or abs(centre - focus) > .5):
                saved[obj] = obj.data
                obj.data = panel
        layers.update()
        print(f"[bay] {len(saved)} distant instances use the studio draft meshes", flush=True)
        yield
    finally:
        for obj, original in saved.items():
            obj.data = original
        layers.update()


def clean(geometry):
    """Repair zero-length edges without welding across faces or instances.

    The final ring of a turned base can have zero radius. Each quad touching
    it is really a triangle. Keeping the repeated pole creates a degenerate
    triangle in glTF even though the source polygon has positive area.
    Keep the normal of the surviving loop and the face's density and slot.
    """
    vertices, faces, normals, weights, indices, slots, *attributes = geometry
    offset = 0
    repaired = []
    for i, face in enumerate(faces):
        if any(vertices[v] == vertices[face[j-1]] for j, v in enumerate(face)):
            keep = [j for j, v in enumerate(face) if vertices[v] != vertices[face[j-1]]]
            if len(keep) < 3:
                raise ValueError(f"Collapsed source polygon {i}")
            repaired.append((i, offset, keep))
        offset += len(face)
    if offset != len(normals):
        raise ValueError("Expected one normal per face corner")
    if not repaired:
        return geometry
    result = list(faces)
    loops = []
    cursor = 0
    for i, offset, keep in repaired:
        result[i] = tuple(faces[i][j] for j in keep)
        loops.extend(normals[cursor:offset])
        loops.extend(normals[offset + j] for j in keep)
        cursor = offset + len(faces[i])
    loops.extend(normals[cursor:])
    print(f"[bay] removed repeated corners on {len(repaired)} source polygons", flush=True)
    return vertices, result, loops, weights, indices, slots, *attributes
