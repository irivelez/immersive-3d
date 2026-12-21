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

# Material slots shared by every roll mesh. Bone knobs are matte ivory (parchment); the
# title tags are parchment, aged papyrus or parchment stained red or ochre. The library has no
# dyed parchment yet: red leather and ochre stucco stand in for it, both matte and without the
# wools' sheen, which turned red tags pink and ochre ones cream.
SLOTS = ("papyrus", "papyrus_aged", "leather_red", "linen", "parchment", "wood_dark", "parchment", "ink",
         "leather_red", "stucco_ochre")
END, BODY_NEW, LEATHER, LINEN, TAG, KNOB_WOOD, KNOB_BONE, BLACK, TAG_RED, TAG_OCHRE = range(10)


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

    def bridge_each(self, a, b, mats):
        """Like bridge, with a material per face (one per segment of the ring)."""
        n = len(a)
        for j in range(n):
            k = (j + 1) % n
            self.faces.append((a[j], a[k], b[k], b[j]))
            self.mats.append(mats[j])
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
    # the hollow core sits off centre and is often squeezed to a slit, as in rolls kept long
    # under others: a round dark pith in every end is what made them read as cut logs
    cy, cz = (c * radius for c in spec.get("core_off", (0.0, 0.0)))
    squeeze = spec.get("core_squeeze", 1.0)
    tele = spec.get("telescope", 0.0) * radius / R0
    steps = [(u, d * radius / R0) for u, d in spec.get("steps", ())]
    seam = spec.get("seam", 0.014)
    phase0 = spec.get("phase", 0.0)
    body_mat = spec.get("body", BODY_NEW)
    end_mat = spec.get("end", END)
    rim_mat = BODY_NEW            # the outermost turns, handled and dusty: darker edges
    cap = spec.get("cap")         # a leather or linen hood drawn over the front end

    def P(x, r, theta):
        return (ox + x, oy + fy * r * math.cos(theta), oz + fz * r * math.sin(theta))

    angles = [2 * math.pi * j / segs + phase0 for j in range(segs)]
    rim_r = [radius * (1.0 - seam * j / segs) for j in range(segs)]

    def Q(x, u, j, scale=1.0):
        """A point of the end face: `u` runs from the hollow core (0) to the rim (1)."""
        t = angles[j]
        y = (1.0 - u) * (cy + core * scale * math.cos(t)) + u * rim_r[j] * math.cos(t)
        z = (1.0 - u) * (cz + core * scale * squeeze * math.sin(t)) + u * rim_r[j] * math.sin(t)
        return (ox + x, oy + fy * y, oz + fz * z)

    def relief(u):
        """How far the face at `u` stands back (+) or out (-): the telescoped cone of a roll
        pushed from its core, and a step or two where a run of turns slipped."""
        x = -tele * (1.0 - u) ** 1.4
        for u0, d in steps:
            x -= d * (1.0 - min(1.0, max(0.0, (u - u0 + 0.025) / 0.05)))
        return x

    if cap is not None:
        # A hood over the end: a low dome of leather or linen, its edge folded back over the body.
        dome = spec.get("dome", 0.004) * radius / R0
        rings = []
        for u, x in ((0.25, -dome * 0.94), (0.55, -dome * 0.7), (0.8, -dome * 0.36), (0.95, -0.0006),
                     (1.02, 0.004), (1.03, 0.012)):
            rings.append(b.ring([P(x, rim_r[j] * u + (0.0012 if u > 1 else 0.0), t) for j, t in enumerate(angles)]))
        b.fan(rings[0], b.v(P(-dome, 0.0, 0.0)), cap)
        for low, high in zip(rings, rings[1:]):
            b.bridge(low, high, cap)
        body_mat = cap
    elif lod == "hi":
        # The spiral of the wound sheet: turns bunch and spread (a warped radial phase),
        # some gaps open wider than others, and single turns stand proud or sink back. Two or
        # three wide gaps are drawn darker, so the end reads as one sheet wound on itself.
        turns = spec.get("turns", 12)
        per_turn = 4
        count = turns * per_turn
        groove = spec.get("groove", 0.0014)
        warp_a, warp_f, warp_p = rng.uniform(0.25, 0.45), rng.uniform(1.3, 2.6), rng.uniform(0, 6.3)
        depth = [rng.uniform(0.25, 1.0) * (2.2 if rng.random() < 0.12 else 1.0) for _ in range(turns + 4)]
        jitter = [rng.uniform(-0.0006, 0.0006) for _ in range(turns + 4)]
        gaps = set(rng.sample(range(2, turns), k=min(turns - 2, rng.randint(2, 3))))
        for n in gaps:
            depth[n] = max(depth[n], 2.0)

        def turn_phase(u):
            return turns * (u + warp_a * math.sin(2 * math.pi * warp_f * u + warp_p) / (2 * math.pi * warp_f)
                            - warp_a * math.sin(warp_p) / (2 * math.pi * warp_f))

        def phase_at(u, theta):
            return turn_phase(u) - (theta - phase0) / (2 * math.pi)

        rings = []
        for k in range(count + 1):
            u = k / count
            ring = []
            for j, theta in enumerate(angles):
                x = relief(u)
                if 0 < k < count:
                    phase = phase_at(u, theta)
                    n = max(0, int(math.floor(phase)) + 1)
                    x += groove * depth[n] * (0.5 + 0.5 * math.cos(2 * math.pi * phase)) ** 4
                    x += jitter[n]
                ring.append(Q(x, u, j))
            rings.append(b.ring(ring))
        for k, (low, high) in enumerate(zip(rings, rings[1:])):
            if k >= RIM * count:
                b.bridge(low, high, rim_mat)
                continue
            mats = []
            for j, theta in enumerate(angles):
                phase = phase_at((k + 0.5) / count, theta + math.pi / segs)
                n = max(0, int(math.floor(phase)) + 1)
                f = phase - math.floor(phase)
                mats.append(rim_mat if n in gaps and (f < 0.2 or f > 0.8) else end_mat)
            b.bridge_each(low, high, mats)
    elif lod == "mid":
        rings = []
        us = sorted({0.0, 0.45, RIM, 1.0} | {min(0.95, max(0.05, u0 + d)) for u0, _ in steps for d in (-0.03, 0.03)})
        for u in us:
            rings.append(b.ring([Q(relief(u), u, j) for j in range(segs)]))
        for k, (low, high) in enumerate(zip(rings, rings[1:])):
            b.bridge(low, high, rim_mat if us[k] >= RIM - 1e-6 else end_mat)
    else:
        rings = [b.ring([Q(0.002, 0.0, j, 1.6) for j in range(segs)]),
                 b.ring([Q(0.001, RIM, j) for j in range(segs)]),
                 b.ring([Q(0.0, 1.0, j) for j in range(segs)])]
        b.bridge(rings[0], rings[1], end_mat)
        b.bridge(rings[1], rings[2], rim_mat)

    # The hollow core: a short dark tube into the roll.
    depth = spec.get("core_depth", 0.03)
    if cap is None:
        inner = rings[0]
        bottom = b.ring([Q(depth, 0.0, j, 0.7 if lod != "lo" else 1.0) for j in range(segs)])
        b.bridge(inner, bottom, end_mat)
        b.fan(bottom, b.v((ox + depth + 0.002, oy + fy * cy, oz + fz * cz)), end_mat)

    # The end of the rod the sheet is wound on (umbilicus), with a turned knob, on a few rolls.
    knob = spec.get("knob")
    if knob is not None and end_only is None and cap is None:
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

    # The title tag (sillybos), hanging from the rim of the front end in front of the rolls
    # below: parchment, a strip of papyrus, or parchment stained red or ochre. A strip of
    # skin bends: its upper third leans out, the rest hangs nearly straight.
    tag = spec.get("tag")
    if tag is not None:
        alpha, w, h, tilt, tag_mat = tag
        ax, ay, az = P(-0.0012, radius * 0.97, alpha)
        t = 0.0005
        knee = (ax - math.sin(tilt) * h * 0.32, az - math.cos(tilt) * h * 0.32)
        foot = (knee[0] - math.sin(tilt * 0.35) * h * 0.68, knee[1] - math.cos(tilt * 0.35) * h * 0.68)
        rows = []
        for (x, z) in ((ax, az), knee, foot):
            rows.append([b.v((x - off, ay + sy, z)) for off in (0.0, t) for sy in (-w / 2, w / 2)])
        for upper, lower in zip(rows, rows[1:]):
            b.quad(upper[0], upper[1], lower[1], lower[0], tag_mat)       # front
            b.quad(upper[3], upper[2], lower[2], lower[3], tag_mat)       # back
            b.quad(upper[2], upper[0], lower[0], lower[2], tag_mat)       # edges
            b.quad(upper[1], upper[3], lower[3], lower[1], tag_mat)
        b.quad(rows[-1][0], rows[-1][1], rows[-1][3], rows[-1][2], tag_mat)
        b.quad(rows[0][2], rows[0][3], rows[0][1], rows[0][0], tag_mat)


def tag_footprint(spec, radius, spin):
    """(y0, y1, z0, z1) of a variant's tag around the roll centre, for a roll of `radius`."""
    tag = spec.get("tag")
    if tag is None:
        return None
    alpha, w, h, tilt, _ = tag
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
                    "turns": rng.randint(11, 17), "core": rng.uniform(0.035, 0.09),
                    "core_off": (rng.uniform(-0.22, 0.22), rng.uniform(-0.22, 0.22)),
                    "core_squeeze": rng.choice((1.0, rng.uniform(0.25, 0.7))),
                    "telescope": rng.choice((-1, 1, 1)) * rng.uniform(0.001, 0.007),
                    "steps": [(rng.uniform(0.2, 0.75), rng.choice((-1, 1)) * rng.uniform(0.0015, 0.004))
                              for _ in range(rng.choice((0, 1, 1, 2)))],
                    "groove": rng.uniform(0.0009, 0.0015),
                    "seam": rng.uniform(0.01, 0.02), "core_depth": rng.uniform(0.012, 0.03),
                    "body": rng.choice((END, BODY_NEW, BODY_NEW)), "kind": kind,
                    "end": END if rng.random() < 0.4 else BODY_NEW}
            if kind == "flat":
                squash = rng.uniform(0.74, 0.9)
                spec["flat"] = (1.0 + (1.0 - squash) * 0.55, squash)
            if kind == "loose":
                spec["turns"] = rng.randint(7, 10)
                spec["groove"] = 0.0022
                spec["core"] = rng.uniform(0.16, 0.26)
                spec["telescope"] = rng.choice((-1, 1)) * rng.uniform(0.006, 0.014)
            if kind in ("leather", "linen"):
                spec["sleeve"] = kind
                spec["sleeve_start"] = rng.uniform(0.006, 0.02)
            if kind in ("cap_leather", "cap_linen"):
                spec["cap"] = LEATHER if kind == "cap_leather" else LINEN
                spec["dome"] = rng.uniform(0.002, 0.006)
            if tagged:
                spec["tag"] = (math.radians(rng.uniform(-125, -55)), rng.uniform(0.016, 0.026),
                               rng.uniform(0.035, 0.065), math.radians(rng.uniform(6, 22)),
                               rng.choice((TAG_RED, TAG_RED, TAG_OCHRE, TAG_OCHRE, TAG, BODY_NEW)))
            specs.append(spec)

    for kind, plain, tagged in (("plain", 6, 4), ("flat", 4, 2), ("loose", 2, 1), ("leather", 1, 1)):
        add(kind, False, plain)
        add(kind, True, tagged)
    # Rarer looks (weight 1 against 2): a linen sleeve, and hoods of red leather over the front end.
    for kind, tagged in (("linen", False), ("cap_leather", False), ("cap_leather", True)):
        add(kind, tagged, 1)
        specs[-1]["weight"] = 1
    # End-caps, rarer too: the rod's turned knob of wood or bone, and one edition aged all over.
    for mat, tagged in ((KNOB_WOOD, False), (KNOB_BONE, False), (KNOB_WOOD, True)):
        add("plain", tagged, 1)
        specs[-1].update(core=rng.uniform(0.24, 0.32), core_off=(0.0, 0.0), core_squeeze=1.0, weight=1,
                         knob=(rng.uniform(0.012, 0.02), rng.uniform(0.008, 0.011), mat))
    add("plain", False, 1)
    specs[-1].update(end=BODY_NEW, body=BODY_NEW, weight=1)
    return specs


def aged(specs, indices):
    """Of `indices`, those whose front end is aged papyrus: for rolls deep in a pigeonhole."""
    return [i for i in indices if specs[i].get("end") == BODY_NEW and "cap" not in specs[i]] or list(indices)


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


def roll_radius(rng):
    """A roll's radius: a few thin rolls (3 to 4.2 cm across), most 4 to 6 cm, a few thick."""
    roll = rng.random()
    if roll < 0.28:
        return rng.uniform(0.015, 0.021)
    if roll < 0.84:
        return min(0.031, max(0.02, rng.gauss(0.0262, 0.003)))
    return rng.uniform(0.03, 0.035)


def layout(rng, width, height, fill):
    """Rolls laid in one by one, each into the lowest of a few tries, a little biased to one
    side so the top of the pile slopes. `fill` is the share of the cell height used."""
    circles = []
    top = height * fill
    side = rng.choice((-1.0, 1.0))
    bias = rng.uniform(0.0, 0.06)
    fails = 0
    r = roll_radius(rng)
    while fails < 30 and len(circles) < 160:
        # diameters from 3 to 7 cm; rolls of one work, copied together, come in runs of a size
        r = r * rng.uniform(0.95, 1.05) if circles and rng.random() < 0.45 else roll_radius(rng)
        r = min(0.035, max(0.015, r))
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
            spec = rng.choice(tagged if (z - r > 0.06 and rng.random() < 0.2) else plain)
            p = _protrusion(rng)
            if p > 0.05 and "tag" not in spec and spec.get("end") != BODY_NEW and rng.random() < 0.8:
                spec = rng.choice([q for q in plain if q.get("end") == BODY_NEW and "cap" not in q] or plain)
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
