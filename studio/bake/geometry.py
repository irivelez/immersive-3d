"""Bound the cost of the repeated hall kit before flattening it into UV receivers."""
from contextlib import contextmanager


@contextmanager
def adapt(hall, focus, detail):
    """Use the studio's own lower-detail kit beyond the two review cameras.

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
    # S5 starts inside the first pair, facing the next ones. At eye height
    # the oblique view at the focus also frames the following right shaft.
    stations = {2, 3}
    if focus:
        stations.add(focus)
    saved = {}
    try:
        for obj in nave.objects:
            if not obj.name.startswith("column_"):
                continue
            station = round(obj.location.y / hall.bay)
            following = focus and station == focus + 1 and obj.location.x > 0
            if station not in stations and not following:
                saved[obj] = obj.data
                obj.data = column
        for obj in shell.objects:
            if not obj.name.startswith("balustrade_") or obj.name.startswith("balustrade_post_"):
                continue
            centre = (obj.location.y / hall.bay) + .125
            if all(abs(centre - station) > .5 for station in stations):
                saved[obj] = obj.data
                obj.data = panel
        layers.update()
        print(f"[bay] {len(saved)} distant instances use the studio draft meshes", flush=True)
        yield
    finally:
        for obj, original in saved.items():
            obj.data = original
        layers.update()


def _fan(points):
    """Find a stable triangulation for small, planar caps in the studio kit.

    The tiny last circle on a volute needs radial spokes. A console profile
    instead has a reflex corner, so find a visible vertex for its fan. Leave
    other polygons to Blender when no well-conditioned fan exists.
    """
    n = len(points)
    centre = tuple(sum(c) / n for c in zip(*points))
    offsets = [tuple(x - m for x, m in zip(p, centre)) for p in points]
    radius = max(abs(x) for p in offsets for x in p)

    def area(axis):
        a, b = (axis + 1) % 3, (axis + 2) % 3
        return sum(offsets[j-1][a] * p[b] - p[a] * offsets[j-1][b] for j, p in enumerate(offsets))

    axis = max(range(3), key=lambda i: abs(area(i)))
    sign = 1 if area(axis) > 0 else -1
    xy = [(p[(axis + 1) % 3], p[(axis + 2) % 3]) for p in offsets]

    def turn(a, b, c):
        return sign * ((b[0]-a[0]) * (c[1]-a[1]) - (c[0]-a[0]) * (b[1]-a[1]))

    if radius < .001 and all(turn((0, 0), xy[j-1], xy[j]) > 0 for j in range(n)):
        return centre, [(n, j-1 if j else n-1, j) for j in range(n)]
    if min(turn(xy[j-2], xy[j-1], xy[j]) for j in range(n)) > radius**2 * 1e-5:
        return None
    # Require every oriented triangle to be inside the original contour.
    # Maximise the smallest signed area to avoid nearly collinear ears.
    best = None
    score = radius**2 * 1e-5
    for i in range(n):
        fan = [(i, (i+j) % n, (i+j+1) % n) for j in range(1, n-1)]
        quality = min(turn(xy[a], xy[b], xy[c]) for a, b, c in fan)
        if quality > score:
            score = quality
            best = None, fan
    return best


def clean(geometry):
    """Strip collapsed lathe edges and triangulate fragile caps.

    Keep the normal of each surviving loop, with face density, material and
    optional block tags repeated for every piece. Never weld by position.
    """
    vertices, faces, normals, weights, indices, slots, *attributes = geometry
    if len(normals) != sum(map(len, faces)):
        raise ValueError("Expected one normal per face corner")
    result, loops, density, materials, tags = [], [], [], [], []
    points = list(vertices)
    offset = edges = caps = 0
    for i, face in enumerate(faces):
        corners = normals[offset:offset+len(face)]
        offset += len(face)
        if any(vertices[v] == vertices[face[j-1]] for j, v in enumerate(face)):
            keep = [j for j, v in enumerate(face) if vertices[v] != vertices[face[j-1]]]
            if len(keep) < 3:
                raise ValueError(f"Collapsed source polygon {i}")
            face = tuple(face[j] for j in keep)
            corners = [corners[j] for j in keep]
            edges += 1
        split = _fan([vertices[v] for v in face]) if 4 < len(face) <= 32 else None
        if split:
            centre, triangles = split
            if centre is not None:
                face = (*face, len(points))
                points.append(centre)
                corners = [*corners, corners[0]]  # planar cap
            for triangle in triangles:
                result.append(tuple(face[j] for j in triangle))
                loops.extend(corners[j] for j in triangle)
            count = len(triangles)
            caps += 1
        else:
            result.append(face)
            loops.extend(corners)
            count = 1
        density.extend([weights[i]] * count)
        materials.extend([indices[i]] * count)
        if attributes:
            tags.extend([attributes[0][i]] * count)
    if not edges and not caps:
        return geometry
    print(f"[bay] repaired {edges} collapsed pole edges and triangulated {caps} caps", flush=True)
    page = points, result, loops, density, materials, slots
    return (*page, tags) if attributes else page
