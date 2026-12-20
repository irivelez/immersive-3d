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
    off = lean
    return Vector((off * math.cos(heading), off * math.sin(heading), height))


def crown(b, rng, detail, top):
    fronds = 24 if detail else 12
    # the bud: a tight boss of leaf bases where the fronds spring
    b.use("wood_dark").block().lathe([(0.30, -0.6), (0.48, -0.2), (0.42, 0.25), (0.15, 0.6), (0.02, 0.75)],
                                     10 if detail else 6, centre=tuple(top))
    for k in range(fronds):
        age = rng.random()                                  # 0 young (upright) .. 1 old (drooping)
        azimuth = k * GOLDEN + rng.uniform(-0.2, 0.2)
        rise = math.radians(70 - 95 * age + rng.uniform(-10, 10))
        length = rng.uniform(3.8, 5.2) * (0.75 if age < 0.12 else 1.0)
        bend = (0.16 + 0.42 * age) * rng.uniform(0.75, 1.25)  # how fast it arches over, per metre
        frond(b, rng, detail, top + Vector((0, 0, rng.uniform(-0.2, 0.3))), azimuth, rise, length, bend, "foliage")
    for k in range(7 if detail else 4):                    # the dead skirt
        azimuth = rng.uniform(0, 2 * math.pi)
        frond(b, rng, detail, top + Vector((0, 0, -0.5)), azimuth, math.radians(rng.uniform(-80, -60)),
              rng.uniform(2.6, 3.6), 0.05, "papyrus_aged")


def frond(b, rng, detail, base, azimuth, rise, length, bend, material):
    """A rachis that arches under its own weight, with leaflets in a V along its outer
    three quarters, longest at the middle of the frond."""
    b.use(material).block()
    step = 0.13 if detail else 0.32
    n = max(6, int(length / step))
    ds = length / n
    heading = Vector((math.cos(azimuth), math.sin(azimuth), 0.0))
    side = Vector((-math.sin(azimuth), math.cos(azimuth), 0.0))
    pts, dirs = [], []
    p = Vector(base)
    angle = rise
    for i in range(n + 1):
        d = heading * math.cos(angle) + Vector((0, 0, math.sin(angle)))
        pts.append(p.copy())
        dirs.append(d)
        p = p + d * ds
        angle -= bend * ds
        angle = max(angle, -math.pi / 2 + 0.1)
    # rachis: a flat ribbon, wider at the base
    left, right = [], []
    for i, (q, d) in enumerate(zip(pts, dirs)):
        w = 0.05 * (1.0 - 0.8 * i / n) + 0.008
        left.append(q - side * w)
        right.append(q + side * w)
    lv, rv = b.verts([tuple(v) for v in left]), b.verts([tuple(v) for v in right])
    for i in range(n):
        b.face((lv[i], rv[i], rv[i + 1], lv[i + 1]))
    # leaflets: thin blades rising from both sides in a V and drooping at the tip
    start = int(n * 0.22)
    for i in range(start, n):
        q, d = pts[i], dirs[i]
        t = (i - start) / max(1, n - start)
        up = d.cross(side).normalized()
        if up.z < 0:
            up = -up
        for s in (-1.0, 1.0):
            if rng.random() < 0.16:                         # torn and missing leaflets
                continue
            blade = (0.85 * math.sin(math.pi * (0.15 + 0.85 * t)) ** 0.7 + 0.12) * rng.uniform(0.8, 1.15)
            lift = 0.55 + rng.choice((-0.45, 0.0, 0.35)) + rng.uniform(-0.12, 0.12)   # leaflets in several ranks
            out = (side * s * math.cos(lift) + up * math.sin(lift)).normalized()
            tip = q + out * blade + d * (0.3 * blade) - Vector((0, 0, rng.uniform(0.15, 0.35) * blade))
            width = 0.028 if detail else 0.06
            a = q - d * width
            c = q + d * width
            e = tip + d * width * 0.3
            f = tip - d * width * 0.3
            b.face(b.verts([tuple(a), tuple(c), tuple(e), tuple(f)]))
