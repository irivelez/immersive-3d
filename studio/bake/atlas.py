"""Deterministic lightmap charts. No Blender context or third-party packer required.

Positions must be in world metres. Keep vertex indices shared inside a mesh and
distinct between instances. Faces may be triangles or simple planar polygons.
"""
from bisect import bisect_left, insort
from collections import deque
from math import ceil, isfinite, sqrt


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(v):
    length = sqrt(_dot(v, v))
    if not length or not isfinite(length):
        raise ValueError("Zero-area or non-finite face. Remove degenerate faces before unwrapping.")
    return v[0] / length, v[1] / length, v[2] / length


def _topology(vertices, faces):
    """Newell normals and candidate neighbours across oppositely wound edges."""
    edges = {}
    neighbours = [[] for _ in faces]
    normals = []
    for i, face in enumerate(faces):
        x = y = z = 0.0
        prev = face[-1]
        for current in face:
            a, b = vertices[prev], vertices[current]
            x += (a[1] - b[1]) * (a[2] + b[2])
            y += (a[2] - b[2]) * (a[0] + b[0])
            z += (a[0] - b[0]) * (a[1] + b[1])
            other = edges.pop((current, prev), None)
            if other is not None:
                neighbours[i].append(other)
                neighbours[other].append(i)
            else:
                edges[prev, current] = i
            prev = current
        normals.append(_unit((x, y, z)))
    return normals, neighbours


def _separated(a, b):
    """A supporting line of a separates b. Conservative on concave polygons."""
    x, y = a[-1]
    for u, v in a:
        nx, ny = v - y, x - u
        # Use local coordinates to keep tolerance independent of distance to origin.
        eps = 1e-12 * (nx * nx + ny * ny)
        if eps and all((p - x) * nx + (q - y) * ny >= -eps for p, q in b):
            if all((p - x) * nx + (q - y) * ny <= eps for p, q in a):
                return True
        x, y = u, v
    return False


def _overlaps(poly, bounds, accepted):
    x0, y0, x1, y1 = bounds
    for (a, b, c, d), other in accepted.values():
        if x0 < c and x1 > a and y0 < d and y1 > b:
            if not (_separated(poly, other) or _separated(other, poly)):
                return True
    return False


def _charts(vertices, faces, weights):
    normals, neighbours = _topology(vertices, faces)
    used = bytearray(len(faces))
    for seed, normal in enumerate(normals):
        if used[seed]:
            continue
        # Keep vertical strips upright and the nave axis straight on horizontal
        # slabs. The chart plane is fixed for the whole flood, never per edge.
        axis = (0, 0, 1) if abs(normal[2]) < 0.9 else (0, 1, 0)
        u = _unit(_cross(axis, normal))
        v = _cross(normal, u)
        pending = deque([seed])
        seen = {seed}
        accepted = {}
        # Bound quadratic overlap checks on very finely tessellated patches.
        while pending and len(accepted) < 256:
            i = pending.popleft()
            if _dot(normal, normals[i]) < 0.82 or not 0.8 <= weights[i] / weights[seed] <= 1.25:
                continue
            poly = [(_dot(vertices[j], u), _dot(vertices[j], v)) for j in faces[i]]
            xs, ys = zip(*poly)
            bounds = min(xs), min(ys), max(xs), max(ys)
            if _overlaps(poly, bounds, accepted):
                continue
            accepted[i] = bounds, poly
            used[i] = 1
            for j in neighbours[i]:
                if not used[j] and j not in seen:
                    seen.add(j)
                    pending.append(j)

        boxes = [bounds for bounds, _ in accepted.values()]
        x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
        x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
        scale = max(weights[i] for i in accepted)
        width, height = (x1 - x0) * scale, (y1 - y0) * scale
        # Orient tall along V. Rotate rather than mirror to preserve winding.
        if width > height:
            yield height, width, {i: [((y1 - y) * scale, (x - x0) * scale) for x, y in points]
                                  for i, (_, points) in accepted.items()}
        else:
            yield width, height, {i: [((x - x0) * scale, (y - y0) * scale) for x, y in points]
                                  for i, (_, points) in accepted.items()}


def _pack(charts, density, size, margin):
    """Best-fit decreasing-height shelves. Every slot has integer pixel bounds."""
    slots = []
    shelves = []  # (remaining width, shelf bottom), all tall enough by sort order
    top = 0
    for width, height, _ in charts:
        w = max(1, ceil(width * density)) + 2 * margin
        h = max(1, ceil(height * density)) + 2 * margin
        index = bisect_left(shelves, (w,))
        if index == len(shelves):
            if top + h > size or w > size:
                return None
            space, y = size, top
            top += h
        else:
            space, y = shelves.pop(index)
        slots.append((size - space, y, w, h))
        if space - w >= 1 + 2 * margin:
            insort(shelves, (space - w, y))
    return slots


def unwrap(vertices, faces, weights, size, margin):
    """Return UV loops in original polygon order and JSON-safe packing stats.

    Weights are relative linear texel densities. Adjacent near-planar polygons
    with similar weights share a chart at its highest requested weight. Reserve
    margin pixels per side (2 * margin between charts) for Cycles EXTEND.
    """
    if not faces or len(faces) != len(weights):
        raise ValueError("Expected one density weight per face and at least one face")
    if size <= 0 or margin < 0 or any(w <= 0 or not isfinite(w) for w in weights):
        raise ValueError("Expected positive atlas size and weights, nonnegative margin")
    charts = sorted(_charts(vertices, faces, weights), key=lambda c: (c[1], c[0]), reverse=True)
    minimum = (2 * margin + 1) * ceil(sqrt(len(charts)))
    if size < minimum:
        raise ValueError(f"{len(charts)} charts need at least {minimum}px with margin {margin}. "
                         "Increase atlas size, split the mesh or reduce margin.")
    # Search for the largest feasible uniform linear multiplier. Always keep a
    # successful arrangement because rounding to whole texels can change shelves.
    low = 0.0
    high = min((size - 2 * margin) / charts[0][1],
               size / sqrt(sum(w * h for w, h, _ in charts)))
    slots = None
    for trial in range(16):
        density = high if trial == 0 else (low + high) / 2
        fit = _pack(charts, density, size, margin)
        if fit is None:
            high = density
        else:
            low, slots = density, fit
            if low == high:
                break
    if slots is None:
        raise ValueError("No usable atlas density. Split the mesh or increase size.")

    loops = [None] * len(faces)
    area = 0.0
    for (width, height, polys), (x, y, w, h) in zip(charts, slots):
        # Centre the subpixel rounding slack equally in both gutters.
        x0, y0 = x + (w - width * low) / 2, y + (h - height * low) / 2
        for i, poly in polys.items():
            loops[i] = [((x0 + u * low) / size, (y0 + v * low) / size) for u, v in poly]
            area += abs(sum(poly[j-1][0] * v - poly[j-1][1] * u for j, (u, v) in enumerate(poly))) / 2
    return loops, dict(density=low, size=size, margin=margin, charts=len(charts),
                       occupancy=area * (low / size) ** 2,
                       packed=sum(w * h for _, _, w, h in slots) / size ** 2)
