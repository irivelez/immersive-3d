"""Deterministic lightmap charts. No Blender context or third-party packer required.

Positions must be in world metres. Keep vertex indices shared inside a mesh and
distinct between instances. Faces may be triangles or simple planar polygons.
"""
from bisect import bisect_left, insort
from collections import deque
from itertools import accumulate
from math import ceil, dist, isfinite, sqrt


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
    neighbours = [[-1] * len(face) for face in faces]
    normals = []
    for i, face in enumerate(faces):
        x = y = z = 0.0
        prev = face[-1]
        for j, current in enumerate(face):
            a, b = vertices[prev], vertices[current]
            x += (a[1] - b[1]) * (a[2] + b[2])
            y += (a[2] - b[2]) * (a[0] + b[0])
            z += (a[0] - b[0]) * (a[1] + b[1])
            other = edges.pop((current, prev), None)
            if other is not None:
                face_id, edge = other
                neighbours[i][j-1] = face_id
                neighbours[face_id][edge] = i
            else:
                edges[prev, current] = i, j-1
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


def _oriented(width, height, polys):
    # Orient tall along V. Rotate rather than mirror to preserve winding.
    if width > height:
        return height, width, {i: [(height - y, x) for x, y in points] for i, points in polys.items()}
    return width, height, polys


def _align_strip(poly, bounds):
    """Keep a sloping rail or a diagonal bronze bar thin in the atlas."""
    x0, y0, x1, y1 = bounds
    a, b = max(((x - poly[j-1][0], y - poly[j-1][1]) for j, (x, y) in enumerate(poly)),
               key=lambda edge: edge[0]**2 + edge[1]**2)
    if a and b:
        length = sqrt(a*a + b*b)
        flat = [((a*x + b*y) / length, (a*y - b*x) / length) for x, y in poly]
        xs, ys = zip(*flat)
        u0, v0, u1, v1 = min(xs), min(ys), max(xs), max(ys)
        if (u1-u0) * (v1-v0) < .9 * (x1-x0) * (y1-y0):
            return (u0, v0, u1, v1), flat
    return bounds, poly


def _rims(faces, neighbours, used):
    """Walk quad strips from a boundary, including a cap with independent vertices.

    A studio lathe can omit its cap or duplicate the entire rim for a hard
    edge. Never weld coincident positions to infer this topology: overlapping
    instances must have completely independent lightmaps.
    """
    visited = set()
    for seed, face in enumerate(faces):
        if used[seed] or len(face) != 4:
            continue
        for edge, adjacent in enumerate(neighbours[seed]):
            if adjacent >= 0 and len(faces[adjacent]) == 4:
                continue
            row = []
            i, k = seed, edge
            while (i, k) not in visited and not used[i]:
                visited.add((i, k))
                row.append((i, k))
                side = (k+1) % 4
                j = neighbours[i][side]
                if j < 0 or len(faces[j]) != 4:
                    break
                i, k = j, faces[j].index(faces[i][side])
                if i == seed and k == edge:
                    if len(row) >= 8:
                        yield row
                    break


def _next_row(row, faces, neighbours, used):
    next_row = []
    for i, k in row:
        side = (k+2) % 4
        j = neighbours[i][side]
        if j < 0 or used[j] or len(faces[j]) != 4:
            return []
        next_row.append((j, (faces[j].index(faces[i][side]) - 1) % 4))
    return next_row


class _Shaft(dict):
    """A chart that needs row placement once its final texel pitch is known."""

    def __init__(self, polys, axis):
        super().__init__(polys)
        self.axis = axis

    def place_rows(self, loops, size):
        # Rotation turns an ascending generator into a descending U axis.
        axis = self.axis
        rows = sorted({pt[axis] for i in self for pt in loops[i]}, reverse=axis == 0)
        if len(rows) < 5:
            return
        # Keep the chart footprint. Move 30% of its height to the first
        # two drums, where the visitor sees the veins and flute stops up close.
        first, last = rows[0], rows[-1]
        pitch = last - first
        positions = []
        for row in rows:
            t = (row - first) / pitch
            positions.append((first + pitch * (.7 * t + .3 * min(1., 7. * t))) * size)

        # A millimetre V-joint can coincide with a texel centre and smear
        # its darkness across centimetres of marble. Straddle the boundary
        # between two samples. Move the entire V rigidly, including its lips.
        for j in range(2, len(rows) - 2):
            a, centre, b = positions[j-1:j+2]
            if max(abs(a - centre), abs(b - centre)) > .45:
                continue
            if min(abs(a - positions[j-2]), abs(positions[j+2] - b)) <= 1.:
                continue
            shift = round(centre) - centre
            positions[j-1:j+2] = [a + shift, centre + shift, b + shift]
        mapping = {row: value / size for row, value in zip(rows, positions)}
        for i in self:
            loops[i] = [(mapping[u], v) if axis == 0 else (u, mapping[v]) for u, v in loops[i]]


def _belt_chart(width, height, polys, segments):
    # The nave shafts have 24 flutes and much slower change along the axis.
    # Spend ~six texels per flute even at 7 px/m. Apply the same transform
    # to all drum rows, including their fine grooves.
    if segments >= 64 and height > max(8., 1.6 * width):
        sx, sy = 2.6, .45
        w, h, chart = _oriented(width * sx, height * sy,
                                {i: [(x*sx, y*sy) for x, y in p] for i, p in polys.items()})
        return w, h, _Shaft(chart, 0 if width * sx > height * sy else 1)
    # A flute stop or a moulding can be only 24 mm across, yet run eight
    # metres around a column. Spend extra samples along the profile only.
    if segments >= 24 and width > 5. and height < .6:
        return _oriented(width, height * 2.5,
                         {i: [(x, y * 2.5) for x, y in p] for i, p in polys.items()})
    return _oriented(width, height, polys)


def _belts(vertices, faces, weights, normals, neighbours, used):
    """Measure the rim and generator in metres, with one seam down a drum."""
    for row in _rims(faces, neighbours, used):
        n = len(row)
        polys = {}
        height = 0
        while row:
            weight = weights[row[0][0]]
            if len({i for i, _ in row}) != n or any(
                    weights[i] != weight or neighbours[i][(k+1) % 4] != row[(j+1) % n][0]
                    for j, (i, k) in enumerate(row)):
                break
            lengths, rises = [], []
            for i, k in row:
                a, b, c, d = (vertices[faces[i][(k+t) % 4]] for t in range(4))
                lengths.append(max(dist(a, b), dist(c, d)) * weight)
                rises.append(dist(a, d) * weight)
            if min(lengths) <= 0 or min(rises) <= 0:
                break
            # Keep millimetre drum grooves on their parent shaft. At a
            # lightmap's density each groove is a fraction of a pixel. A
            # separate island per side would give it an unrelated irradiance.
            rise = sum(rises) / n
            if polys and (weight != weights[previous[0][0]] or
                          (min(rise, previous_rise) > .005 * weight and
                           any(_dot(normals[i], normals[p]) < .75 for (i, _), (p, _) in zip(row, previous))) or
                          any(not .8 <= a / b <= 1.25 for a, b in zip(lengths, widths))):
                yield _belt_chart(offsets[-1], height, polys, n)
                polys = {}
                height = 0
            if not polys:
                widths = lengths
                offsets = list(accumulate(widths, initial=0.0))
            top = height + rise
            for j, (i, k) in enumerate(row):
                left, right = offsets[j:j+2]
                quad = [(left, height), (right, height), (right, top), (left, top)]
                polys[i] = quad[-k:] + quad[:-k]
                used[i] = 1
            previous, previous_rise = row, rise
            row = _next_row(row, faces, neighbours, used)
            height = top
        if polys:
            yield _belt_chart(offsets[-1], height, polys, n)


def _charts(vertices, faces, weights):
    normals, neighbours = _topology(vertices, faces)
    used = bytearray(len(faces))
    yield from _belts(vertices, faces, weights, normals, neighbours, used)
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
            facing = _dot(normal, normals[i])
            if facing < .45 or not 0.8 <= weights[i] / weights[seed] <= 1.25:
                continue
            if facing < .82:
                # Millimetre slab chamfers should follow the receiving plane,
                # not sample unrelated one-pixel strips beside every joint.
                face = faces[i]
                lengths = [dist(vertices[a], vertices[face[k-1]]) for k, a in enumerate(face)]
                if len(face) != 4 or min(lengths) > min(.03, .1 * max(lengths)):
                    continue
            poly = [(_dot(vertices[j], u), _dot(vertices[j], v)) for j in faces[i]]
            xs, ys = zip(*poly)
            bounds = min(xs), min(ys), max(xs), max(ys)
            if _overlaps(poly, bounds, accepted):
                continue
            accepted[i] = bounds, poly
            used[i] = 1
            for j in neighbours[i]:
                if j >= 0 and not used[j] and j not in seen:
                    seen.add(j)
                    pending.append(j)

        if len(accepted) == 1 and len(faces[seed]) == 4:
            bounds, poly = accepted[seed]
            accepted[seed] = _align_strip(poly, bounds)
        boxes = [bounds for bounds, _ in accepted.values()]
        x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
        x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
        scale = max(weights[i] for i in accepted)
        width, height = (x1 - x0) * scale, (y1 - y0) * scale
        yield _oriented(width, height, {i: [((x - x0) * scale, (y - y0) * scale) for x, y in points]
                                         for i, (_, points) in accepted.items()})


def _pack(charts, density, size, margin):
    """Pack tall pieces first, filling the lowest gap in the skyline.

    Long walls next to much shorter columns leave large voids on fixed-height
    shelves. Keep straight spans ordered by height, then by narrowest first.
    """
    slots = []
    skyline, begins, ends = [], {}, {}

    def insert(x, y, width):
        span = y, width, x
        insort(skyline, span)
        begins[x] = ends[x + width] = span

    def remove(span):
        _, width, x = span
        del skyline[bisect_left(skyline, span)], begins[x], ends[x + width]

    insert(0, 0, size)
    for width, height, _ in charts:
        w = max(1, ceil(width * density)) + 2 * margin
        h = max(1, ceil(height * density)) + 2 * margin
        while True:
            level, span, x = skyline[0]
            if level + h > size or w > size:
                return None
            remove(skyline[0])
            if span >= w:
                break
            # Raise a too-narrow gap just enough to join its lower neighbour.
            left, right = ends.get(x), begins.get(x + span)
            adjacent = left if left and (not right or left[0] <= right[0]) else right
            remove(adjacent)
            insert(min(x, adjacent[2]), adjacent[0], span + adjacent[1])
        slots.append((x, level, w, h))
        insert(x, level + h, w)
        if span > w:
            insert(x + w, level, span - w)
    return slots


def _intervals(poly, y):
    # Even-odd fill, skipping horizontal edges and counting shared endpoints
    # only once. Works for both windings and for concave console profiles.
    xs = []
    a, b = poly[-1]
    for u, v in poly:
        if (b > y) != (v > y):
            xs.append(a + (u - a) * (y - b) / (v - b))
        a, b = u, v
    xs.sort()
    return zip(xs[::2], xs[1::2])


def _anchor(loops, indices, rect, size, margin):
    """Keep at least one pixel centre inside narrow curved ornamental strips.

    A one-pixel bounding box need not contain a sample of the polygon itself.
    If a chart would disappear, move an interior point to the nearest texel
    centre and scale about it just enough to preserve the reserved gutters.
    """
    x, y, width, height = rect
    candidates = []
    for i in indices:
        poly = [(u * size, v * size) for u, v in loops[i]]
        ys = [v for _, v in poly]
        low, high = min(ys), max(ys)
        for row in range(ceil(low - .5), ceil(high - .5)):
            for a, b in _intervals(poly, row + .5):
                if ceil(a - .5) + .5 < b:
                    return False
        centre = (high + low) * .5
        for a, b in _intervals(poly, centre):
            candidates.append((min(b - a, high - low), (a + b) * .5, centre))
    if not candidates:
        return False

    def fit(value, start, span):
        low, high = start + margin, start + span - margin
        target = max(low + .5, min(high - .5, int(value) + .5))
        scale = min(1., (target-low) / max(1e-9, value-low),
                    (high-target) / max(1e-9, high-value))
        return scale, (target - value * scale) / size

    _, a, b = max(candidates)
    sx, tx = fit(a, x, width)
    sy, ty = fit(b, y, height)
    for i in indices:
        loops[i] = [(u * sx + tx, v * sy + ty) for u, v in loops[i]]
    return True


def _snap_chart(loops, indices, grid):
    """Save low mantissa bits in meshopt without changing the shape of tiny joints.

    Rounding an entire island together keeps every shared edge identical.
    Compare all four possible triangles of a quad, since Blender chooses the
    diagonal later. Keep the original chart if a corner turns or gets thin.
    """
    def turn(poly, j):
        x, y = poly[j]
        a, b = poly[j-1]
        u, v = poly[j-2]
        return (x-a) * (v-b) - (y-b) * (u-a)

    snapped = {}
    for i in indices:
        source = loops[i]
        if len(source) > 4:
            return
        result = [(round(u * grid) / grid, round(v * grid) / grid) for u, v in source]
        for j in range(len(source)):
            area = turn(source, j)
            if not area or abs(turn(result, j) - area) > .25 * abs(area):
                return
        snapped[i] = result
    for i, poly in snapped.items():
        loops[i] = poly


def unwrap(vertices, faces, weights, size, margin, *, snap=False):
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
    # A binary grid survives glTF's V flip exactly. Maximum movement per
    # component is 1/64 of a texel. The same UVs go into Cycles and glTF.
    grid = 1 << max(16, (size - 1).bit_length() + 5)
    reanchored = 0
    for (width, height, polys), (x, y, w, h) in zip(charts, slots):
        # One pixel is already reserved along each axis. Use it all on
        # sub-pixel islands so tiny cap UVs survive glTF float precision.
        sx, sy = max(low, 1 / width), max(low, 1 / height)
        x0, y0 = x + (w - width * sx) / 2, y + (h - height * sy) / 2
        for i, poly in polys.items():
            loops[i] = [((x0 + u * sx) / size, (y0 + v * sy) / size) for u, v in poly]
        if isinstance(polys, _Shaft):
            polys.place_rows(loops, size)
        if snap:
            _snap_chart(loops, polys, grid)
        if _anchor(loops, polys, (x, y, w, h), size, margin):
            reanchored += 1
    area = sum(abs(sum(poly[j-1][0] * v - poly[j-1][1] * u
                       for j, (u, v) in enumerate(poly))) / 2 for poly in loops)
    return loops, dict(density=low, size=size, margin=margin, charts=len(charts),
                       occupancy=area, reanchored=reanchored,
                       packed=sum(w * h for _, _, w, h in slots) / size ** 2)
