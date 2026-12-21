"""Date palms for the world beyond the walls. Owner: the approach session.

Phoenix dactylifera, modelled from the plant (no scan; invention in form, evidence in
kind: the date palm is the tree of Egypt's gardens). A slender trunk 12 to 19 m tall,
rough with the stubs of old leaf bases; a crown of pinnate fronds 3.5 to 5 m long, the
young ones rising, the old ones arching over and drooping; the dead ones hang brown under
the crown. Each variant is one mesh; the scene places many instances of a few variants.
"""
import math
import random

from mathutils import Vector

from .approach_kit import Builder

GOLDEN = math.pi * (3.0 - math.sqrt(5.0))


def palm_mesh(name, seed, detail, height):
    rng = random.Random(seed)
    b = Builder(name, seed=seed)
    top = trunk(b, rng, detail, height)
    crown(b, rng, detail, top)
    return b.mesh()


def trunk(b, rng, detail, height):
    """Rings of leaf-base stubs, every other ring turned half a step: the diamond pattern."""
    b.use("wood_dark").block()
    segs = 9 if detail else 6
    step = 0.24 if detail else 1.2
    count = max(4, int(height / step))
    lean = rng.uniform(0.02, 0.06) * height
    heading = rng.uniform(0.0, 2.0 * math.pi)
    rings = []
    for i in range(count + 1):
        t = i / count
        off = lean * t * t
        cx, cy = off * math.cos(heading), off * math.sin(heading)
        r = 0.33 - 0.07 * t + 0.16 * max(0.0, 0.06 - t) / 0.06
        if detail:
            r += 0.045 if i % 2 else 0.0
        turn = (math.pi / segs) * (i % 2)
        rings.append(b.verts([(cx + r * math.cos(turn + 2 * math.pi * k / segs),
                               cy + r * math.sin(turn + 2 * math.pi * k / segs), t * height) for k in range(segs)]))
    for low, high in zip(rings, rings[1:]):
        for k in range(segs):
            m = (k + 1) % segs
            b.face((low[k], low[m], high[m], high[k]))
    if detail >= 2:
        # the cut leaf bases ("boots"): broad flat scales that overlap, worn short low on the
        # trunk and full under the crown, some broken off
        first = 0.3
        for i in range(int(count * first), count):
            t = i / count
            grow = min(1.0, (t - first) / 0.35)
            off = lean * t * t
            c = Vector((off * math.cos(heading), off * math.sin(heading), t * height))
            r = 0.33 - 0.07 * t + 0.045
            turn = (math.pi / segs) * (i % 2)
            for k in range(segs):
                if rng.random() < 0.12:
                    continue
                ang = turn + 2 * math.pi * (k + 0.5) / segs + rng.uniform(-0.12, 0.12)
                o = Vector((math.cos(ang), math.sin(ang), 0.0))
                tg = Vector((-math.sin(ang), math.cos(ang), 0.0))
                half = rng.uniform(0.09, 0.13)
                root = c + o * (r - 0.03)
                lift = Vector((0.0, 0.0, rng.uniform(0.10, 0.18) * (0.5 + 0.5 * grow)))
                stick = o * rng.uniform(0.04, 0.09) * (0.3 + 0.7 * grow)
                v = b.verts([tuple(x) for x in (root - tg * half, root + tg * half,
                                                 root + tg * half * 0.8 + stick + lift,
                                                 root - tg * half * 0.8 + stick + lift)])
                b.face((v[0], v[1], v[2], v[3]))
    off = lean
    return Vector((off * math.cos(heading), off * math.sin(heading), height))


def crown(b, rng, detail, top):
    fronds = (14, 36, 44)[detail]
    # the bud: a tight boss of leaf bases where the fronds spring
    b.use("wood_dark").block().lathe([(0.30, -0.6), (0.48, -0.2), (0.42, 0.25), (0.15, 0.6), (0.02, 0.75)],
                                     10 if detail else 6, centre=tuple(top))
    for k in range(fronds):
        age = rng.random()                                  # 0 young (upright) .. 1 old (drooping)
        azimuth = k * GOLDEN + rng.uniform(-0.2, 0.2)
        rise = math.radians(70 - 95 * age + rng.uniform(-10, 10))
        length = rng.uniform(3.8, 5.2) * (0.75 if age < 0.12 else 1.0)
        bend = (0.12 + 0.36 * age) * rng.uniform(0.8, 1.2)    # how fast it arches over, per metre
        frond(b, rng, detail, top + Vector((0, 0, rng.uniform(-0.2, 0.3))), azimuth, rise, length, bend, "foliage")
    for k in range(7 if detail else 4):                    # the dead skirt
        azimuth = rng.uniform(0, 2 * math.pi)
        frond(b, rng, detail, top + Vector((0, 0, -0.5)), azimuth, math.radians(rng.uniform(-80, -60)),
              rng.uniform(2.6, 3.6), 0.05, "papyrus_aged")


def frond(b, rng, detail, base, azimuth, rise, length, bend, material):
    """A rachis that arches under its own weight: stiff spines near its base, then leaflets
    about 0.3 to 0.6 m long (the date palm's, not the long soft leaflets of a coconut) in
    two ranks a side, one raised and one lowered, so the frond has the date palm's V and
    its spiky, many-planed look. At full detail each leaflet is folded along its midrib."""
    b.use(material).block()
    step = (0.3, 0.1, 0.07)[detail]
    n = max(6, int(length / step))
    ds = length / n
    heading = Vector((math.cos(azimuth), math.sin(azimuth), 0.0))
    side = Vector((-math.sin(azimuth), math.cos(azimuth), 0.0))
    pts, dirs, ups = [], [], []
    p = Vector(base)
    angle = rise
    for i in range(n + 1):
        d = heading * math.cos(angle) + Vector((0, 0, math.sin(angle)))
        up = d.cross(side).normalized()
        if up.z < 0:
            up = -up
        pts.append(p.copy())
        dirs.append(d)
        ups.append(up)
        p = p + d * ds
        angle -= bend * ds
        angle = max(angle, -math.pi / 2 + 0.1)
    # rachis: a flat ribbon, or a keeled triangle at full detail, wider at the base
    rails = []
    for i, (q, up) in enumerate(zip(pts, ups)):
        w = 0.05 * (1.0 - 0.8 * i / n) + 0.008
        ring = [q - side * w, q + side * w]
        if detail >= 2:
            ring.append(q + up * w * 0.9)
        rails.append(b.verts([tuple(v) for v in ring]))
    for r0, r1 in zip(rails, rails[1:]):
        if len(r0) == 2:
            b.face((r0[0], r0[1], r1[1], r1[0]))
        else:
            for a_, c_ in ((0, 1), (1, 2), (2, 0)):
                b.face((r0[a_], r0[c_], r1[c_], r1[a_]))
    width = (0.07, 0.03, 0.02)[detail]
    ranks = (0.15,) if detail == 0 else (-0.3, 0.5)
    spines, start = int(n * 0.06), int(n * 0.2)
    for i in range(spines, n):
        q, d, up = pts[i], dirs[i], ups[i]
        if i < start:
            if detail:                                      # spines on the petiole
                for s in (-1.0, 1.0):
                    out = (side * s * 0.8 + up * 0.45 + d * 0.6).normalized()
                    leaflet(b, q, out, up, rng.uniform(0.08, 0.2), 0.01, 0.0, False)
            continue
        t = (i - start) / max(1, n - start)
        reach_ = 0.3 + 0.32 * math.sin(math.pi * min(1.0, 0.08 + 0.95 * t)) ** 0.8
        for s in (-1.0, 1.0):
            for j, elev in enumerate(ranks):
                if rng.random() < 0.06:                     # a few torn leaflets
                    continue
                e = elev + rng.uniform(-0.15, 0.15)
                out = (side * s * math.cos(e) + up * math.sin(e)).normalized()
                axis = (out + d * rng.uniform(0.45, 0.75)).normalized()   # leaflets point to the tip
                q0 = q + d * (ds * 0.5 * j)                 # the two ranks alternate along the rachis
                leaflet(b, q0, axis, up, reach_ * rng.uniform(0.85, 1.1), width, rng.uniform(0.08, 0.22),
                        detail >= 2)


def leaflet(b, base, axis, up, length, width, sag, folded):
    """A lanceolate blade from `base` along `axis`, its tip sagging a little; folded in a V
    along the midrib when `folded`."""
    tip = base + axis * length - Vector((0.0, 0.0, sag * length))
    a = (tip - base).normalized()
    lat = a.cross(up)
    if lat.length < 1e-6:
        lat = a.orthogonal()
    lat.normalize()
    nrm = lat.cross(a).normalized()
    m1 = base + (tip - base) * 0.2
    m2 = base + (tip - base) * 0.7
    if folded:
        e1 = lat * (width * 0.75) + nrm * (width * 0.5)
        e2 = -lat * (width * 0.75) + nrm * (width * 0.5)
        v = b.verts([tuple(x) for x in (base, m1 + e1, m2 + e1 * 0.6, tip, m2 + e2 * 0.6, m1 + e2)])
        b.face((v[0], v[1], v[2], v[3]))
        b.face((v[0], v[3], v[4], v[5]))
    else:
        v = b.verts([tuple(x) for x in (base, m1 + lat * width, tip, m1 - lat * width)])
        b.face((v[0], v[1], v[2], v[3]))
