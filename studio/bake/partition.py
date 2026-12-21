"""Split the studio's indexed architecture into open Y slabs in world metres.

Input faces are triangles or simple planar polygons as in atlas.unwrap. No
Blender state, caps, welding by position or dependencies on object names.
"""
from array import array
from bisect import bisect_left, bisect_right
from heapq import merge
from math import hypot, inf, isfinite


def _pieces(points):
    """Keep convex faces whole. A concave face can clip into disjoint pieces,
    so triangulate it first, carrying the original loop indices through.
    """
    ring = list(range(len(points)))
    if len(ring) == 3:
        yield ring
        return

    # Project onto the coordinate plane with the largest signed area.
    def area(axis):
        a, b = (axis + 1) % 3, (axis + 2) % 3
        return sum(points[i-1][a] * p[b] - p[a] * points[i-1][b] for i, p in enumerate(points))

    axis = max(range(3), key=lambda j: abs(area(j)))
    sign = 1 if area(axis) > 0 else -1
    flat = [(p[(axis + 1) % 3], p[(axis + 2) % 3]) for p in points]

    def turn(i, j, k):
        (x, y), (a, b), (c, d) = flat[i], flat[j], flat[k]
        return sign * ((a - x) * (d - y) - (b - y) * (c - x))

    if all(turn(i-1, i, (i+1) % len(ring)) >= 0 for i in ring):
        yield ring
        return
    while len(ring) > 3:
        for j, b in enumerate(ring):
            a, c = ring[j-1], ring[(j+1) % len(ring)]
            if turn(a, b, c) <= 0:
                continue
            if any(turn(a, b, p) >= 0 and turn(b, c, p) >= 0 and turn(c, a, p) >= 0
                   for p in ring if p not in (a, b, c)):
                continue
            yield a, b, c
            del ring[j]
            break
        else:
            raise ValueError("Cannot triangulate cut face. Check for self-intersecting edges.")
    yield ring


def _clip(face, points, normals, ring, low, high):
    """Visit each original edge once. Interpolate directly from its endpoints
    at both cuts so adjacent pages get identical positions and loop normals.
    """
    clipped = []
    for j, a in enumerate(ring):
        b = ring[(j+1) % len(ring)]
        if low <= points[a][1] <= high:
            clipped.append((face[a], points[a], normals[a]))
        increasing = points[a][1] < points[b][1]
        start, end = (a, b) if increasing else (b, a)
        p, q = points[start], points[end]
        for cut in ((low, high) if increasing else (high, low)):
            if p[1] < cut < q[1]:
                t = (cut - p[1]) / (q[1] - p[1])
                pos = (p[0] + t * (q[0] - p[0]), cut, p[2] + t * (q[2] - p[2]))
                n = tuple(x + t * (y - x) for x, y in zip(normals[start], normals[end]))
                length = hypot(*n)
                normal = tuple(x / length for x in n) if length > 1e-12 else normals[start]
                clipped.append(((face[start], face[end], cut), pos, normal))
    return clipped


def _slices(face, points, loops, low, high, subdivisions):
    ys = [p[1] for p in points]
    start, end = min(ys), max(ys)
    # Tessellate long runs, avoiding extra cuts through small detail. A common
    # internal plane has the same edge key on both sides, so it is not a seam.
    a = bisect_right(subdivisions, max(low, start))
    b = bisect_left(subdivisions, min(high, end))
    cuts = subdivisions[a:b] if b - a >= 2 else ()
    if not cuts and low <= start and end <= high:
        yield zip(face, points, loops)
        return
    breaks = (low, *cuts, high)
    for ring in _pieces(points):
        y0, y1 = min(ys[i] for i in ring), max(ys[i] for i in ring)
        for left, right in zip(breaks, breaks[1:]):
            if y1 > left and y0 < right:
                yield _clip(face, points, loops, ring, left, right)


def _page(geometry, selected, offsets, snap, low, high, subdivisions, anchors):
    src, polys, corner, density, material, library, *attributes = geometry
    vertices, faces, normals, weights, indices, slots = [], [], [], [], [], []
    tags = []
    seen, remap = {}, {}
    for i in selected:
        face = polys[i]
        points = []
        for k in face:
            p = src[k]
            points.append((p[0], snap[p[1]], p[2]) if p[1] in snap else p)
        loops = corner[offsets[i]:offsets[i] + len(face)]
        pieces = (zip(face, points, loops),) if i in anchors else _slices(face, points, loops, low, high, subdivisions)
        for piece in pieces:
            local = []
            for key, pos, normal in piece:
                if key not in seen:
                    seen[key] = len(vertices)
                    vertices.append(pos)
                local.append(seen[key])
                normals.append(normal)
            faces.append(tuple(local))
            weights.append(density[i])
            slot = material[i]
            if slot not in remap:
                remap[slot] = len(slots)
                slots.append(library[slot])
            indices.append(remap[slot])
            if attributes:
                tags.append(attributes[0][i])
    if faces:
        page = vertices, faces, normals, weights, indices, slots
        return (*page, tags) if attributes else page
    return None


def split(geometry, cuts, *, subdivisions=(), anchors=None):
    """Yield one geometry tuple or None per interval in increasing Y order.

    Coplanar faces belong to the interval starting at the cut. A crossing face
    has coincident boundary loops in both pages. Place cuts between column
    axes, e.g. (bay_index + .5) * hall.bay, to keep their quad belts intact.
    Optional subdivisions split long triangles without splitting their page.
    An optional seventh array of opaque per-face attributes follows the cuts.
    An anchor maps a face index to a station in metres. Give every face of
    a small independent prop the same station to keep it on one page.
    """
    cuts = tuple(cuts)
    if any(not isfinite(y) for y in cuts) or any(a >= b for a, b in zip(cuts, cuts[1:])):
        raise ValueError("Expected strictly increasing, finite Y cuts")
    subdivisions = tuple(sorted(set(subdivisions) - set(cuts)))
    if not all(map(isfinite, subdivisions)):
        raise ValueError("Expected finite Y subdivisions")
    # Object-local points pass through several single precision transforms.
    # Snap only near the designated planes, never between distinct instances.
    planes = sorted((*cuts, *subdivisions))
    snap = dict(zip(array('f', planes), planes))
    if len(snap) != len(planes):
        raise ValueError("Two cuts coincide at mesh precision")
    vertices, faces, normals, weights, indices, _, *attributes = geometry
    anchors = anchors or {}
    if any(not (0 <= i < len(faces) and isfinite(y)) for i, y in anchors.items()):
        raise ValueError("Invalid anchored face or station")
    if len(attributes) > 1 or (attributes and len(attributes[0]) != len(faces)):
        raise ValueError("Expected one attribute record per face")
    if planes:
        for y in {p[1] for p in vertices}:
            if y in snap:
                continue
            k = bisect_left(planes, y)
            close = min(planes[max(0, k-1):k+1], key=lambda cut: abs(y-cut))
            if abs(y - close) <= max(1e-6, abs(close) * 2**-22):
                snap[y] = close
    if len(faces) != len(weights) or len(faces) != len(indices):
        raise ValueError("Expected a density weight and material index per face")

    # One start and end per source face, even for a wall spanning every page.
    # Each yielded page can be released before constructing the next.
    starts = [array('I') for _ in range(len(cuts) + 1)]
    ends, offsets = array('I'), array('Q')
    offset = 0
    for i, face in enumerate(faces):
        if i in anchors:
            low = high = anchors[i]
        else:
            ys = [vertices[k][1] for k in face]
            low, high = min(ys), max(ys)
        first = bisect_right(cuts, snap.get(low, low))
        starts[first].append(i)
        ends.append(max(first, bisect_left(cuts, snap.get(high, high))))
        offsets.append(offset)
        offset += len(face)
    if len(normals) != offset:
        raise ValueError("Expected one normal per face corner")

    active = array('I')
    bounds = (-inf, *cuts, inf)
    for page, group in enumerate(starts):
        current = array('I', merge(active, group))
        active = array('I', (i for i in current if ends[i] > page))
        yield _page(geometry, current, offsets, snap, bounds[page], bounds[page + 1], subdivisions, anchors)
