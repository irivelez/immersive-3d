"""Papyrus rolls: a few modelled variants, the 2D piles they settle into, and the
merged stand-ins that replace them at a distance.

A roll lies along its local +X: the end that faces the room is at x = 0 and the roll runs
back into the cupboard to x = length. The variants are modelled at the nominal size of
D.kit.roll and scaled per instance (length on X, radius on Y and Z).

Evidence and analogy: rolls stored lying in pigeonholes, ends out, with a parchment title
tag (sillybos) hanging from the end, are described by Cicero (Att. 4.4a, 4.8) and shown on
the Neumagen relief (Roman, analogy). Protective sleeves of leather or cloth (diphthera,
phainoles) are attested in Greek and Roman use (analogy). The proportions of the piles,
the share of sleeves and tags and the telescoped ends are our invention.
"""
import math
import random

import bmesh
import bpy

from .. import materials
from ..config import D

R0 = D.kit.roll.diameter / 2
L0 = D.kit.roll.length

RIM = 0.82          # the end face from this share of the radius outwards is the darker rim

# Material slots shared by every roll mesh.
SLOTS = ("papyrus", "papyrus_aged", "leather_red", "linen", "parchment", "wood_dark", "parchment", "ink")  # bone knobs: matte ivory
END, BODY_NEW, LEATHER, LINEN, TAG, KNOB_WOOD, KNOB_BONE, BLACK = range(8)


def _material_list():
    return [materials.get(name) for name in SLOTS]


def _mesh(name, verts, faces, mats, smooth=40.0, tones=None):
    """`tones`: one value in 0..1 per face, written as the face attribute `ax_random` so that
    every roll in a merged pile takes its own shade from the material library."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate(clean_customdata=False)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    for material in _material_list():
        mesh.materials.append(material)
    if tones is not None and len(mesh.polygons) == len(tones):
        attr = mesh.attributes.new("ax_random", "FLOAT", "FACE")
        attr.data.foreach_set("value", tones)
    if len(mesh.polygons):
        mesh.polygons.foreach_set("material_index", mats[:len(mesh.polygons)])
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        try:
            mesh.set_sharp_from_angle(angle=math.radians(smooth))
        except Exception:
            pass
    mesh.update()
    return mesh


class Builder:
    """Collects vertices and faces with a material index per face."""

    def __init__(self):
        self.verts, self.faces, self.mats, self.tones = [], [], [], []
        self.tone = 0.0          # the shade of the roll being built, 0..1

    def v(self, p):
        self.verts.append(tuple(p))
        return len(self.verts) - 1

    def ring(self, points):
        return [self.v(p) for p in points]

    def bridge(self, a, b, mat, closed=True):
        n = len(a)
        for j in range(n if closed else n - 1):
            k = (j + 1) % n
            self.faces.append((a[j], a[k], b[k], b[j]))
            self.mats.append(mat)
            self.tones.append(self.tone)

    def fan(self, ring, centre, mat):
        n = len(ring)
        for j in range(n):
            self.faces.append((ring[j], ring[(j + 1) % n], centre))
            self.mats.append(mat)
            self.tones.append(self.tone)

    def quad(self, a, b, c, d, mat):
        self.faces.append((a, b, c, d))
        self.mats.append(mat)
        self.tones.append(self.tone)


def roll_into(b, spec, lod, at=(0.0, 0.0, 0.0), radius=R0, length=L0, end_only=None):
    """Add one roll to builder `b`. `spec` holds the variant's look; `lod` is 'hi', 'mid' or 'lo'."""
    ox, oy, oz = at
    fy, fz = spec.get("flat", (1.0, 1.0))
    rng = random.Random(spec["seed"])
    segs = {"hi": 32, "mid": 14, "lo": 7}[lod]
    core = radius * spec.get("core", 0.14)
    tele = spec.get("telescope", 0.0) * radius / R0
    seam = spec.get("seam", 0.014)
    phase0 = spec.get("phase", 0.0)
    body_mat = spec.get("body", BODY_NEW)
    end_mat = spec.get("end", END)
    rim_mat = BODY_NEW            # the outermost turns, handled and dusty: darker edges

    def P(x, r, theta):
        return (ox + x, oy + fy * r * math.cos(theta), oz + fz * r * math.sin(theta))

    angles = [2 * math.pi * j / segs + phase0 for j in range(segs)]
    rim_r = [radius * (1.0 - seam * j / segs) for j in range(segs)]

    # The end that faces the room: rings from the hollow core out to the rim.
    if lod == "hi":
        # The spiral of the wound sheet: turns bunch and spread (a warped radial phase),
        # some gaps open wider than others, and single turns stand proud or sink back.
        turns = spec.get("turns", 12)
        per_turn = 4
        count = turns * per_turn
        groove = spec.get("groove", 0.0006)
        warp_a, warp_f, warp_p = rng.uniform(0.25, 0.45), rng.uniform(1.3, 2.6), rng.uniform(0, 6.3)
        depth = [rng.uniform(0.25, 1.0) * (2.2 if rng.random() < 0.12 else 1.0) for _ in range(turns + 4)]
        jitter = [rng.uniform(-0.0006, 0.0006) for _ in range(turns + 4)]

        def turn_phase(u):
            return turns * (u + warp_a * math.sin(2 * math.pi * warp_f * u + warp_p) / (2 * math.pi * warp_f)
                            - warp_a * math.sin(warp_p) / (2 * math.pi * warp_f))
        rings = []
        for k in range(count + 1):
            u = k / count
            ring = []
            for j, theta in enumerate(angles):
                r = core + (rim_r[j] - core) * u
                x = -tele * (1.0 - u) ** 1.4
                if 0 < k < count:
                    phase = turn_phase(u) - (theta - phase0) / (2 * math.pi)
                    n = max(0, int(math.floor(phase)) + 1)
                    x += groove * depth[n] * (0.5 + 0.5 * math.cos(2 * math.pi * phase)) ** 4
                    x += jitter[n]
                ring.append(P(x, r, theta))
            rings.append(b.ring(ring))
        for k, (low, high) in enumerate(zip(rings, rings[1:])):
            b.bridge(low, high, rim_mat if k >= RIM * count else end_mat)
    elif lod == "mid":
        rings = []
        for u in (0.0, 0.45, RIM, 1.0):
            rings.append(b.ring([P(-tele * (1.0 - u) ** 1.4, core + (rim_r[j] - core) * u, t)
                                 for j, t in enumerate(angles)]))
        for k, (low, high) in enumerate(zip(rings, rings[1:])):
            b.bridge(low, high, rim_mat if k == 2 else end_mat)
    else:
        rings = [b.ring([P(0.002, core * 1.6, t) for t in angles]),
                 b.ring([P(0.001, core * 1.6 + (rim_r[j] - core * 1.6) * RIM, t) for j, t in enumerate(angles)]),
                 b.ring([P(0.0, rim_r[j], t) for j, t in enumerate(angles)])]
        b.bridge(rings[0], rings[1], end_mat)
        b.bridge(rings[1], rings[2], rim_mat)

    # The hollow core: a short dark tube into the roll.
    depth = spec.get("core_depth", 0.03)
    inner = rings[0]
    bottom = b.ring([P(depth, core * 0.7 if lod != "lo" else core, t) for t in angles])
    b.bridge(inner, bottom, end_mat)
    b.fan(bottom, b.v(P(depth + 0.002, 0.0, 0.0)), end_mat)

    # The end of the rod the sheet is wound on (umbilicus), with a turned knob, on a few rolls.
    knob = spec.get("knob")
    if knob is not None and end_only is None:
        out, head, mat = knob
        rod = core * 0.8
        k_angles = angles if lod == "hi" else angles[::2]
        profile = ((depth * 0.6, rod), (-out * 0.55, rod), (-out * 0.62, head * 0.8), (-out * 0.8, head),
                   (-out, head * 0.75))
        previous = None
        for x, r in profile:
            ring = b.ring([P(x, r, t) for t in k_angles])
            if previous is not None:
                b.bridge(previous, ring, mat)
            previous = ring
        b.fan(previous, b.v(P(-out - 0.002, 0.0, 0.0)), mat)

    # The body, slightly irregular along its length.
    rim = rings[-1]
    run = end_only or length
    stations = (0.0, 0.33, 0.7, 1.0) if lod == "hi" else (0.0, 1.0)
    swell = [1.0] + [1.0 + rng.uniform(-0.012, 0.018) for _ in stations[1:]]
    previous = rim
    for s, f in zip(stations[1:], swell[1:]):
        ring = b.ring([P(run * s, rim_r[j] * f, t) for j, t in enumerate(angles)])
        b.bridge(previous, ring, body_mat)
        previous = ring
    b.fan(previous, b.v(P(run + 0.001, 0.0, 0.0)), end_mat if end_only is None else body_mat)

    # A sleeve of leather or linen over most of the body.
    sleeve = spec.get("sleeve")
    if sleeve is not None and lod != "lo":
        s0 = spec.get("sleeve_start", 0.012)
        out = radius + 0.0018
        mat = LEATHER if sleeve == "leather" else LINEN
        lip_in = b.ring([P(s0, rim_r[j] * 1.004, t) for j, t in enumerate(angles)])
        lip_out = b.ring([P(s0 - 0.0006, out + rng.uniform(-0.0004, 0.0004), t) for t in angles])
        b.bridge(lip_in, lip_out, mat)
        previous = lip_out
        for s in ((0.35, 0.7, 1.0) if lod == "hi" else (1.0,)):
            x = s0 + (run + 0.004 - s0) * s
            ring = b.ring([P(x, out + rng.uniform(-0.0006, 0.0006), t) for t in angles])
            b.bridge(previous, ring, mat)
            previous = ring
        b.fan(previous, b.v(P(run + 0.005, 0.0, 0.0)), mat)

    # The title tag (sillybos), hanging from the rim of the front end: parchment on about half
    # the tagged looks, a strip of papyrus on the others.
    tag = spec.get("tag")
    if tag is not None:
        alpha, w, h, tilt = tag
        tag_mat = TAG if spec["seed"] % 2 else BODY_NEW
        ax, ay, az = P(-0.0012, radius * 0.97, alpha)
        dx, dz = -math.sin(tilt) * h, -math.cos(tilt) * h
        t = 0.0005
        pts = []
        for depth_off in (0.0, t):
            for (sy, sz) in ((-w / 2, 0.0), (w / 2, 0.0), (w / 2, 1.0), (-w / 2, 1.0)):
                pts.append((ax + dx * sz - depth_off, ay + sy, az + dz * sz))
        idx = [b.v(p) for p in pts]
        f, k = idx[:4], idx[4:]
        b.quad(f[0], f[1], f[2], f[3], tag_mat)
        b.quad(k[3], k[2], k[1], k[0], tag_mat)
        for i in range(4):
            j = (i + 1) % 4
            b.quad(f[i], k[i], k[j], f[j], tag_mat)


def tag_footprint(spec, radius, spin):
    """(y0, y1, z0, z1) of a variant's tag around the roll centre, for a roll of `radius`."""
    tag = spec.get("tag")
    if tag is None:
        return None
    alpha, w, h, tilt = tag
    fy, fz = spec.get("flat", (1.0, 1.0))
    ay = fy * radius * math.cos(alpha + spin)
    az = fz * radius * math.sin(alpha + spin)
    return (ay - w / 2, ay + w / 2, az - h * math.cos(tilt), az)


def variant_specs(seed):
    """The looks a roll can have. Indices are stable: hi and mid meshes share them."""
    rng = random.Random(seed)
    specs = []

    def add(kind, tagged, n):
        for _ in range(n):
            spec = {"seed": rng.randrange(1 << 30), "phase": rng.uniform(0, 2 * math.pi),
                    "turns": rng.randint(11, 17), "core": rng.uniform(0.08, 0.18),
                    "telescope": rng.choice((-1, 1, 1)) * rng.uniform(0.001, 0.007),
                    "seam": rng.uniform(0.01, 0.02), "core_depth": rng.uniform(0.02, 0.045),
                    "body": rng.choice((END, BODY_NEW, BODY_NEW)), "kind": kind,
                    "end": END if rng.random() < 0.4 else BODY_NEW}
            if kind == "flat":
                spec["flat"] = (rng.uniform(1.06, 1.12), rng.uniform(0.82, 0.9))
            if kind == "loose":
                spec["turns"] = rng.randint(7, 10)
                spec["groove"] = 0.0014
                spec["core"] = rng.uniform(0.22, 0.32)
                spec["telescope"] = rng.choice((-1, 1)) * rng.uniform(0.006, 0.014)
            if kind in ("leather", "linen"):
                spec["sleeve"] = kind
                spec["sleeve_start"] = rng.uniform(0.006, 0.02)
            if tagged:
                spec["tag"] = (math.radians(rng.uniform(-150, -30)), rng.uniform(0.013, 0.019),
                               rng.uniform(0.024, 0.04), math.radians(rng.uniform(3, 12)))
            specs.append(spec)

    for kind, plain, tagged in (("plain", 5, 3), ("flat", 2, 1), ("loose", 2, 1),
                                ("leather", 1, 1), ("linen", 2, 1)):
        add(kind, False, plain)
        add(kind, True, tagged)
    # End-caps, rarer (weight 1 against 2): the rod's turned knob of wood or bone, and one
    # edition aged all over.
    for mat, tagged in ((KNOB_WOOD, False), (KNOB_BONE, False), (KNOB_WOOD, True)):
        add("plain", tagged, 1)
        specs[-1].update(core=rng.uniform(0.24, 0.32), weight=1,
                         knob=(rng.uniform(0.012, 0.02), rng.uniform(0.008, 0.011), mat))
    add("plain", False, 1)
    specs[-1].update(end=BODY_NEW, body=BODY_NEW, weight=1)
    return specs


def weighted(specs, tagged):
    """Indices of the tagged (or untagged) looks, each repeated by its weight, to pick from."""
    return [i for i, spec in enumerate(specs) if ("tag" in spec) == tagged for _ in range(spec.get("weight", 2))]


def variant_meshes(specs, lod):
    meshes = []
    for i, spec in enumerate(specs):
        b = Builder()
        roll_into(b, spec, lod)
        meshes.append(_mesh(f"roll_{lod}_{i:02d}", b.verts, b.faces, b.mats))
    return meshes


# ---------------------------------------------------------------------------------------
# Piles. A layout is the cross-section of one pigeonhole's pile as seen from the room:
# circles (y, z, r) resting on the cell floor and on each other.

def _rest(y, r, circles):
    z = r
    for cy, cz, cr in circles:
        d = r + cr
        dy = y - cy
        if -d < dy < d:
            z = max(z, cz + math.sqrt(d * d - dy * dy))
    return z


def layout(rng, width, height, fill):
    """Rolls laid in one by one, each into the lowest of a few tries, a little biased to one
    side so the top of the pile slopes. `fill` is the share of the cell height used."""
    circles = []
    top = height * fill
    side = rng.choice((-1.0, 1.0))
    bias = rng.uniform(0.0, 0.06)
    fails = 0
    while fails < 30 and len(circles) < 120:
        r = min(0.036, max(0.019, rng.gauss(R0, 0.0034)))
        best = None
        for _ in range(9):
            y = rng.uniform(r, width - r)
            z = _rest(y, r, circles)
            score = z + bias * side * (y / width - 0.5) + rng.uniform(0.0, 0.006)
            if best is None or score < best[0]:
                best = (score, y, z)
        _, y, z = best
        if z + r > top:
            fails += 1
            continue
        circles.append((y, z, r))
    return circles


def layouts(seed, width, height, count=72):
    """A library of pile cross-sections with a spread of fill levels."""
    rng = random.Random(seed)
    found = []
    for i in range(count):
        roll = rng.random()
        if roll < 0.33:
            fill = rng.uniform(0.88, 0.97)      # full to the shelf above
        elif roll < 0.63:
            fill = rng.uniform(0.6, 0.85)
        elif roll < 0.87:
            fill = rng.uniform(0.32, 0.6)       # half empty
        else:
            fill = rng.uniform(0.08, 0.3)       # a few rolls left
        found.append(layout(rng, width, height, fill))
    return found


def pile_meshes(specs, piles, seed):
    """One merged low-detail mesh per layout: the far stand-in for a whole pigeonhole.
    Only the front 16 cm of each roll is built; the rest is never seen from afar."""
    rng = random.Random(seed)
    plain = [specs[i] for i in weighted(specs, False)]
    tagged = [specs[i] for i in weighted(specs, True)]
    meshes = []
    for i, circles in enumerate(piles):
        b = Builder()
        for y, z, r in circles:
            spec = rng.choice(tagged if (z - r > 0.06 and rng.random() < 0.16) else plain)
            p = _protrusion(rng)
            b.tone = rng.random()
            roll_into(b, spec, "lo", at=(p, y, z), radius=r, end_only=0.16)
        meshes.append(_mesh(f"pile_lo_{i:03d}", b.verts, b.faces, b.mats, smooth=50.0, tones=b.tones))
    return meshes


def _protrusion(rng):
    """How far back from the shelf front a roll's end sits (negative: it sticks out)."""
    roll = rng.random()
    if roll < 0.04:
        return rng.uniform(-0.07, -0.025)      # pulled out to read its tag, and left there
    if roll < 0.1:
        return rng.uniform(-0.022, -0.004)
    if roll < 0.8:
        return rng.uniform(0.006, 0.034)
    if roll < 0.93:
        return rng.uniform(0.034, 0.09)
    return rng.uniform(0.09, 0.16)             # pushed deep: a dark hole in the pile


def protrusion(rng):
    return _protrusion(rng)
