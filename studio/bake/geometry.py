"""Bound the cost of the repeated hall kit before flattening it into UV receivers."""
from contextlib import contextmanager
from math import hypot


def paper_normals(points, normals):
    """Use the facet at a folded edge where smooth normals face into the roll."""
    a, b, c = points
    u = [x-y for x, y in zip(b, a)]
    v = [x-y for x, y in zip(c, a)]
    cross = tuple(u[i-2]*v[i-1] - u[i-1]*v[i-2] for i in range(3))
    length = hypot(*cross)
    if not length:
        raise ValueError("Papyrus triangle collapsed in world space")
    if sum(sum(x*y for x, y in zip(cross, n)) for n in normals) <= .001 * length:
        return [tuple(x / length for x in cross)] * 3
    return normals


def _shaft_faces(order, base_height):
    """Find the studio's complete fluted grid and its independent top cap.

    The first shaft row overlaps the torus. Only that grid crosses the top
    of the base. Geo.grid emits consecutive quads, then Geo.poly duplicates
    its final ring. Refuse a changed kit rather than cutting through a drum.
    """
    start = next(i for i, face in enumerate(order.f)
                 if min(order.v[v][2] for v in face) < base_height < max(order.v[v][2] for v in face))
    end = next(i for i in range(start, len(order.f)) if len(order.f[i]) != 4)
    cap = order.f[end]
    if (len(cap) < 8 or (end - start) % len(cap) or
            order.v[cap[0] - len(cap):cap[0]] != [order.v[v] for v in cap]):
        raise ValueError("Expected a complete Ionic shaft and its matching cap")
    return start, end + 1


def _align_stops(order, start, end):
    """Keep the first and last 3 mm of each flute from folding across a diagonal.

    A full-width plain ring joins a narrow 14-degree stop. Match its angular
    samples to the stop, keeping both the circular profile and all flute cuts.
    The studio grid, including its independent top cap, remains intact.
    """
    cap = order.f[end - 1]
    width = len(cap)
    rings = range(order.f[start][0], cap[0], width)
    plain = []
    for i in rings:
        radii = [hypot(x, y) for x, y, _ in order.v[i:i + width]]
        plain.append(max(radii) - min(radii) < 1e-8)
    joins = [(a, b) if p else (b, a)
             for a, b, p, q in zip(rings, rings[1:], plain, plain[1:]) if p != q]
    if len(joins) != 2:
        raise ValueError("Expected two transitions from plain rings to fluted stops")
    for rim, stop in joins:
        for j in range(width):
            x, y, z = order.v[rim + j]
            u, v, _ = order.v[stop + j]
            scale = hypot(x, y) / hypot(u, v)
            order.v[rim + j] = (u * scale, v * scale, z)


def focal_column(kit, spec):
    """Use the studio's six-step flute stops and 1.5 mm arrises at eye level.

    The review base and capital already contain many sub-texel mouldings.
    Retain them unchanged, including their separate material assignments.
    """
    def column(detail):
        return kit.ionic_column(spec.height, spec.lower_diameter, spec.upper_diameter, spec.flutes,
                                spec.drums, spec.base_height, spec.capital_height, spec.plinth_side, detail)

    review, fine = column(1), column(2)
    first, last = _shaft_faces(review, spec.base_height)
    start, end = _shaft_faces(fine, spec.base_height)
    _align_stops(fine, start, end)
    result = kit.Geo()
    for order, a, b in ((review, 0, first), (fine, start, end), (review, last, len(review.f))):
        # These are independent components. Preserve source indices within
        # each part, including coincident vertices on intentional hard edges.
        faces = order.f[a:b]
        lo = min(min(f) for f in faces)
        hi = max(max(f) for f in faces) + 1
        offset = result.add_verts(order.v[lo:hi]) - lo
        for face, slot in zip(faces, order.m[a:b]):
            result.face((v + offset for v in face), slot)
    return result


@contextmanager
def adapt(hall, focus, detail, fine_shafts=False):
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
    fine = None
    try:
        if focus and fine_shafts and detail == 1:
            geometry = focal_column(orders.geo, hall.column)
            fine = orders._mesh("AX_bake_focal_column", geometry, list(column.materials))
            print(f"[bay] focal Ionic order {geometry.triangles()} triangles", flush=True)
        for obj in nave.objects:
            if not obj.name.startswith("column_"):
                continue
            station = round(obj.location.y / hall.bay)
            following = focus and station == focus + 1 and obj.location.x > 0
            if fine is not None and station == focus:
                saved[obj] = obj.data
                obj.data = fine
            elif station not in stations and not following:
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
        print(f"[bay] {len(saved)} instances use alternate studio meshes", flush=True)
        yield
    finally:
        for obj, original in saved.items():
            obj.data = original
        if fine is not None and not fine.users:
            bpy.data.meshes.remove(fine)
        layers.update()


def _fan(points):
    """Find a stable triangulation for fragile planar caps in the studio kit.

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

    if n > 256:
        # Ears on the fine shaft's 288-sided cap can invert at float32
        # precision. Only accept a level circle within world-space rounding.
        radii = [hypot(x, y) for x, y in xy]
        if axis != 2 or any(p[2] != points[0][2] for p in points) or max(radii) - min(radii) > .00002:
            return None
    if n > 256 or radius < .001:
        if all(turn((0, 0), xy[j-1], xy[j]) > 0 for j in range(n)):
            return centre, [(n, (j-1) % n, j) for j in range(n)]
        if n > 256:
            return None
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
        split = _fan([vertices[v] for v in face]) if 4 < len(face) <= 32 or len(face) > 256 else None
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
