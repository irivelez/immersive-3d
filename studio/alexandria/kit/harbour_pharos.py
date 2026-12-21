"""The Pharos of Alexandria on its rock, about 240 BCE.

Owner: the harbour session.

Evidence, analogy and invention (see also dimensions.json site.pharos):
  * Evidence: a tower of white stone at the east end of Pharos island, standing by the
    reign of Ptolemy II (Strabo 17.1.6; Posidippus). Its height is attested only as a
    range: modern estimates run 100 to 140 m.
  * Later evidence, used as analogy for 240 BCE: the three tiers (square, octagonal, round),
    the tapering square shaft with small windows, the terraces, the long ramp to a raised
    door and the platform come from Arabic descriptions of the 10th to 12th centuries
    (al-Masudi, al-Idrisi, Ibn al-Shaykh) and from Roman coins of Alexandria (1st to 2nd
    century CE), which also show the statue on the roof and Tritons at the corners of the
    first terrace. Proportions follow Thiersch's reconstruction (1909) in outline.
  * Invention: every exact dimension below, the number and placement of the windows,
    the ramp on stone piers with timber spans (an arched ramp is reported, but arches
    are out of place at our date), the enclosure's crenellations, the fire's form, the
    statue's pose and the tower's orientation on its rock (turned to face the harbour
    mouth, which also lets the low sun rake across its broad face).
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

from .. import lib, materials
from ..config import D
from . import harbour_weather
from .harbour_masonry import Mesher, faces_of

COURSE = D.kit.ashlar.course_height        # 0.62 m
BAND = 4 * COURSE                           # one setback every four courses
# invention: one face looks east-north-east to the harbour mouth, and the face to the
# north-north-west takes the sunrise edge-on, so from the sea west of the tower its white
# stone shows a lit edge against the dawn
YAW = math.radians(-15.0)


def _figure(name, material, detail):
    """A standing colossal figure, 1 unit tall, raising a spear in the right hand."""
    m = Mesher()
    # legs
    m.oriented_box((-0.045, 0.0, 0.24), (0.035, 0.045, 0.24), 0.0)
    m.oriented_box((0.05, 0.02, 0.24), (0.035, 0.045, 0.24), 0.0, pitch=math.radians(-6))
    # drapery and torso, tapering up
    m.prism(8 if detail else 6, 0.11, 0.085, 0.36, 0.62, flat=False)
    m.prism(8 if detail else 6, 0.085, 0.075, 0.62, 0.80, flat=False)
    # shoulders and head
    m.oriented_box((0.0, 0.0, 0.81), (0.10, 0.05, 0.03), 0.0)
    m.prism(8 if detail else 6, 0.035, 0.035, 0.84, 0.87, flat=False)
    m.prism(10 if detail else 6, 0.055, 0.045, 0.87, 0.98, flat=False)
    # right arm raised with a spear, left arm down holding a fold
    m.oriented_box((0.13, 0.0, 0.90), (0.025, 0.025, 0.11), 0.0, pitch=0.0)
    m.prism(6, 0.012, 0.012, 0.2, 1.35, cx=0.15, cy=0.0, flat=False)
    m.oriented_box((-0.12, 0.0, 0.68), (0.025, 0.03, 0.13), 0.0)
    return m.mesh(name, material)


def _colossus(name, material, detail, queen=False):
    """A striding royal colossus in Egyptian manner with its back pillar, 1 unit tall.

    Evidence: granite colossi of a Ptolemaic king and queen (about 12 m) were raised from
    the sea at the foot of the Pharos (Empereur's excavations, 1995). Pose after them.
    """
    m = Mesher()
    sides = 8 if detail else 6
    m.box(-0.09, 0.09, 0.035, 0.1, 0.0, 0.86)                      # back pillar
    m.box(-0.12, 0.12, -0.16, 0.12, 0.0, 0.05)                     # base
    stride = 0.0 if queen else 0.07
    m.oriented_box((-0.045, -stride, 0.2), (0.03, 0.04, 0.16), 0.0)  # legs
    m.oriented_box((0.045, 0.0, 0.2), (0.03, 0.04, 0.16), 0.0)
    if queen:
        m.prism(sides, 0.085, 0.06, 0.05, 0.5, flat=False)          # sheath dress
    else:
        m.prism(4, 0.095, 0.075, 0.34, 0.47, flat=False, rot=math.pi / 4)   # kilt
    m.prism(sides, 0.07, 0.095, 0.47, 0.70, flat=False)            # torso widening to the shoulders
    for sgn in (-1, 1):
        m.oriented_box((sgn * 0.11, 0.0, 0.55), (0.022, 0.03, 0.15), 0.0)   # arms at the sides
    m.prism(sides, 0.07, 0.05, 0.70, 0.80, flat=False)             # nemes headdress
    m.prism(sides, 0.045, 0.045, 0.80, 0.86, flat=False)
    if queen:
        m.prism(sides, 0.04, 0.035, 0.86, 0.93, flat=False)        # crown of Isis, simplified
        m.oriented_box((0.0, 0.0, 0.97), (0.04, 0.008, 0.04), 0.0)
    else:
        m.prism(sides, 0.05, 0.035, 0.86, 0.93, flat=False)        # double crown
        m.prism(sides, 0.022, 0.03, 0.93, 1.0, flat=False)
    return m.mesh(name, material)


def _pale_stone(name, colour, **changes):
    """Register `name` as a variant of the materials team's limestone_ashlar recipe (joints,
    weathering, block-to-block tone) with another albedo, unless their library has it."""
    from ..materials import library
    if name not in materials.PALETTE:
        _, rough, metal = materials.PALETTE["limestone_ashlar"]
        materials.PALETTE[name] = (colour, rough, metal)
        if name not in library.RECIPES:
            library.RECIPES[name] = dict(library.RECIPES["limestone_ashlar"], target=colour, **changes)
    return materials.get(name)


# a century of salt wind on a sea front: blocks from different beds, tone drifting over tens of
# metres, blotches of salt and lichen, dirt in every joint and recess (the mean stays within
# the director's 0.45-0.65 for this stone)
WEATHERED = dict(joint_dark=0.7, grime=0.65, blockvar=0.12, blockhue=0.035, macro=0.08, vast=0.12,
                 stains=0.14, bedding=0.03)


def _white_stone():
    """Strabo's "white stone" (leukos lithos, 17.1.6): a pale limestone, between the library's
    limestone (0.28-0.38) and white marble (0.50-0.60) albedos, weathered harder by the sea."""
    return _pale_stone("limestone_white", (0.56, 0.535, 0.48), **WEATHERED)


def _stained_stone():
    """The same stone where rain off the sills has run dirt down the face."""
    return _pale_stone("limestone_white_stained", (0.36, 0.345, 0.31), **dict(WEATHERED, grime=0.75))


def _lower_tier(m, z0, height, w0, w1, door_face, door_band, rng, detail, streaks=None):
    """The square tier in bands of four courses, each band set back a little; window slits
    in real recesses. With `streaks`, a weathering streak runs down from under each slit
    over the next two bands, each piece laid on its own band's face."""
    bands = max(1, round(height / BAND))
    bh = height / bands
    window_bands = set(range(3, bands - 1, 2))
    columns = (-9.2, -3.1, 3.1, 9.2)
    faces = faces_of(4, 0.0)

    def width(k):
        return w0 + (w1 - w0) * k / max(bands - 1, 1)

    def streak(f, k, uc, top_w):
        n, t = faces[f]
        up = Vector((0.0, 0.0, 1.0))
        run = rng.uniform(4.5, 7.5)                  # metres below the sill
        drift = rng.uniform(-0.15, 0.15)
        v_sill = 0.42
        start = z0 + k * bh + v_sill
        for j in (k, k - 1, k - 2, k - 3):
            if j < 0:
                break
            lo = max(start - run, z0 + j * bh)
            hi = min(start, z0 + (j + 1) * bh - 0.01)
            if hi <= lo:
                continue
            face = n * (width(j) + 0.012)
            def at(z):
                s_ = (start - z) / run                 # 0 under the sill, 1 at the tip
                half_w = top_w / 2 * (1.0 - 0.75 * s_)
                return uc + drift * s_, half_w
            c0, h0 = at(hi)
            c1, h1 = at(lo)
            streaks.quad(face + t * (c0 - h0) + up * hi, face + t * (c1 - h1) + up * lo,
                          face + t * (c1 + h1) + up * lo, face + t * (c0 + h0) + up * hi)

    for k in range(bands):
        w = width(k)
        zb = z0 + k * bh
        for f, (n, t) in enumerate(faces):
            openings = []
            if detail and k in window_bands:
                for u in columns:
                    if rng.random() < 0.22:
                        continue
                    du = rng.uniform(-0.5, 0.5)
                    openings.append((u + du - 0.3, u + du + 0.3, 0.42, 0.42 + 1.55))
                    if streaks is not None and rng.random() < 0.85:
                        streak(f, k, u + du, rng.uniform(0.8, 1.15))
            if f == door_face and k == door_band:
                openings = [o for o in openings if abs((o[0] + o[1]) / 2) > 3.0]
                openings.append((-1.3, 1.3, 0.0, bh - 0.12))
            if f == door_face and k == door_band + 1:
                openings = [o for o in openings if abs((o[0] + o[1]) / 2) > 3.0]
            m.panel(n * w + Vector((0.0, 0.0, zb)), t, n, -w, w, 0.0, bh, openings, depth=0.9)
        if k + 1 < bands:
            w_next = w0 + (w1 - w0) * (k + 1) / max(bands - 1, 1)
            m.ledge(4, w, w_next, zb + bh, rot=0.0)
    return z0 + height, w1


def _octagon_tier(m, z0, height, a0, a1, rng, detail):
    bands = max(1, round(height / BAND))
    bh = height / bands
    rot = math.pi / 8.0
    faces = faces_of(8, rot)
    for k in range(bands):
        a = a0 + (a1 - a0) * k / max(bands - 1, 1)
        half = a * math.tan(math.pi / 8.0)
        zb = z0 + k * bh
        for f, (n, t) in enumerate(faces):
            openings = []
            if detail and k % 3 == 1 and k < bands - 1:
                openings.append((-0.28, 0.28, 0.45, 0.45 + 1.4))
            m.panel(n * a + Vector((0.0, 0.0, zb)), t, n, -half, half, 0.0, bh, openings, depth=0.8)
        if k + 1 < bands:
            a_next = a0 + (a1 - a0) * (k + 1) / max(bands - 1, 1)
            m.ledge(8, a, a_next, zb + bh, rot=rot)
    return z0 + height


def _parapet(m, sides, apothem, z, height, thickness, rot, merlons, detail):
    """A parapet wall round a terrace, with merlons when `merlons` is set."""
    k = 1.0 / math.cos(math.pi / sides)
    for i in range(sides):
        a0 = rot + (i - 0.5) * 2.0 * math.pi / sides
        a1 = rot + (i + 0.5) * 2.0 * math.pi / sides
        p0 = Vector((apothem * k * math.cos(a0), apothem * k * math.sin(a0), 0.0))
        p1 = Vector((apothem * k * math.cos(a1), apothem * k * math.sin(a1), 0.0))
        length = (p1 - p0).length
        mid = (p0 + p1) / 2
        yaw = math.atan2(p1.y - p0.y, p1.x - p0.x)
        inward = Vector((-math.cos(rot + i * 2.0 * math.pi / sides), -math.sin(rot + i * 2.0 * math.pi / sides), 0.0))
        centre = mid + inward * (thickness / 2)
        m.oriented_box((centre.x, centre.y, z + height / 2), (length / 2 + thickness / 2, thickness / 2, height / 2), yaw)
        if merlons and detail:
            count = max(2, int(length / 2.4))
            for j in range(count):
                s = (j + 0.5) / count - 0.5
                c = centre + Vector((math.cos(yaw), math.sin(yaw), 0.0)) * (s * length)
                m.oriented_box((c.x, c.y, z + height + 0.45), (0.55, thickness / 2, 0.45), yaw)


def _hip_roof(m, cx, cy, hx, hy, z, pitch):
    """A low hipped roof over a rectangle of half-sides hx, hy with its eaves at z, the ridge
    along the longer side, rising `pitch` metres per metre, closed underneath."""
    swap = hy > hx
    a, b = (hy, hx) if swap else (hx, hy)
    r, rise = a - b, b * pitch

    def P(u, v, w):
        return (cx + v, cy + u, w) if swap else (cx + u, cy + v, w)

    c0, c1, c2, c3 = P(-a, -b, z), P(a, -b, z), P(a, b, z), P(-a, b, z)
    r0, r1 = P(-r, 0.0, z + rise), P(r, 0.0, z + rise)
    for face in ([c0, c1, r1, r0], [c2, c3, r0, r1], [c1, c2, r1], [c3, c0, r0], [c3, c2, c1, c0]):
        m.poly(list(reversed(face)) if swap else face)


def _ramp(coll, base, z_door, face_n, face_w, length, detail):
    """The long ramp to the raised door: stone piers carrying timber spans (invention)."""
    piers = Mesher()
    deck = Mesher()
    width = 4.2
    n = Vector(face_n)
    side = Vector((-n.y, n.x, 0.0))
    start = n * face_w          # at the door, on the face
    count = max(4, int(length / 6.5))
    yaw = math.atan2(n.y, n.x)
    for i in range(count + 1):
        s = i / count
        p = start + n * (s * length)
        top = z_door * (1.0 - s)
        if i > 0 and top > 0.4:
            piers.oriented_box((p.x, p.y, (top - 0.45 - 6.0) / 2), (0.9, width / 2 + 0.3, (top - 0.45 + 6.0) / 2), yaw)
    # the deck: a sloped slab with a low timber parapet on each side
    end = start + n * length
    mid = (start + end) / 2
    run = length
    slope = math.atan2(z_door, run)
    m = Matrix.Translation(Vector((mid.x, mid.y, z_door / 2))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(slope, 4, 'Y')
    half_len = math.hypot(run, z_door) / 2
    deck.box(-half_len, half_len, -width / 2, width / 2, -0.45, 0.0, matrix=m)
    for sgn in (-1, 1):
        deck.box(-half_len, half_len, sgn * width / 2 - 0.1 * sgn - 0.1, sgn * width / 2 - 0.1 * sgn + 0.1, 0.0, 1.0, matrix=m)
    lib.add("pharos_ramp_piers", piers.mesh("pharos_ramp_piers", harbour_weather.shore("limestone_rough")), coll,
            loc=base, rot=(0.0, 0.0, YAW))
    lib.add("pharos_ramp_deck", deck.mesh("pharos_ramp_deck", materials.get("wood_dark")), coll,
            loc=base, rot=(0.0, 0.0, YAW))


def _islet(coll, base, sea_drop, detail, seed):
    """The low rock the tower stands on, with a ragged edge and boulders at the waterline."""
    rng = random.Random(seed)
    segments = 72 if detail else 36
    bm = bmesh.new()
    top, shore, foot = [], [], []
    for i in range(segments):
        a = 2.0 * math.pi * i / segments
        # elongated towards the ramp side and the island to the west (+X)
        stretch = 1.0 + 0.55 * max(0.0, math.cos(a - math.pi)) + 0.35 * max(0.0, math.cos(a))
        r = (58.0 + rng.uniform(-6.0, 6.0)) * stretch
        top.append(bm.verts.new((r * math.cos(a), r * math.sin(a), 0.0)))
        r2 = r + rng.uniform(9.0, 16.0)
        shore.append(bm.verts.new((r2 * math.cos(a), r2 * math.sin(a), -sea_drop + rng.uniform(0.1, 1.2))))
        r3 = r2 + rng.uniform(12.0, 20.0)
        foot.append(bm.verts.new((r3 * math.cos(a), r3 * math.sin(a), -sea_drop - 7.0)))
    bm.faces.new(top)
    for ring_a, ring_b in ((top, shore), (shore, foot)):
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((ring_b[i], ring_b[j], ring_a[j], ring_a[i]))
    rock = lib.finish(bm, "pharos_islet", harbour_weather.shore("limestone_rough"), smooth_angle=50.0)
    lib.add("pharos_islet", rock, coll, loc=base, rot=(0.0, 0.0, YAW))

    # boulders: a few shared shapes, many instances, half drowned at the waterline
    shapes = []
    for s in range(4):
        b = bmesh.new()
        bmesh.ops.create_icosphere(b, subdivisions=1 if detail == 0 else 2, radius=1.0)
        for v in b.verts:
            v.co.x *= rng.uniform(0.8, 1.3)
            v.co.y *= rng.uniform(0.7, 1.1)
            v.co.z *= rng.uniform(0.5, 0.8)
            v.co += Vector((rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), rng.uniform(-0.1, 0.1)))
        shapes.append(lib.finish(b, f"pharos_boulder_{s}", harbour_weather.shore("limestone_rough")))
    count = 160 if detail else 60
    for i in range(count):
        a = rng.uniform(0.0, 2.0 * math.pi)
        stretch = 1.0 + 0.55 * max(0.0, math.cos(a - math.pi)) + 0.35 * max(0.0, math.cos(a))
        r = (58.0 * stretch) + rng.uniform(6.0, 22.0)
        x, y = r * math.cos(a), r * math.sin(a)
        ca, sa = math.cos(YAW), math.sin(YAW)
        wx, wy = base[0] + ca * x - sa * y, base[1] + sa * x + ca * y
        size = rng.uniform(1.2, 3.2)
        lib.add(f"pharos_boulder_{i:03d}", shapes[i % len(shapes)], coll,
                loc=(wx, wy, base[2] - sea_drop + rng.uniform(-0.8, 0.5)),
                rot=(rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 6.28)),
                scale=(size, size, size))


def _smoke(coll, source, detail, rng, toward=-15.0, length=150.0, rise=20.0):
    """Smoke from the lantern fire, bending over downwind and thinning as it spreads: a
    chain of overlapping puffs of volume. Each puff is a sphere whose density falls from
    its centre and is broken by noise; the object's colour carries its density, so one
    material serves them all. `toward` is the drift in the hall frame, degrees from +Y
    towards +X (downwind of the north-westerly that brings the ships in)."""
    material = bpy.data.materials.new("hb_smoke")
    try:
        material.use_nodes = True
    except Exception:
        pass
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    volume = nodes.new("ShaderNodeVolumePrincipled")
    volume.inputs["Color"].default_value = (0.66, 0.64, 0.61, 1.0)
    volume.inputs["Anisotropy"].default_value = 0.5
    coords = nodes.new("ShaderNodeTexCoord")
    ball = nodes.new("ShaderNodeTexGradient")
    ball.gradient_type = 'SPHERICAL'
    links.new(coords.outputs["Object"], ball.inputs["Vector"])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.6
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.6
    links.new(coords.outputs["Object"], noise.inputs["Vector"])
    wisps = nodes.new("ShaderNodeMapRange")
    wisps.inputs["From Min"].default_value = 0.38
    wisps.inputs["From Max"].default_value = 0.72
    links.new(noise.outputs["Fac"], wisps.inputs["Value"])
    info = nodes.new("ShaderNodeObjectInfo")
    split = nodes.new("ShaderNodeSeparateColor")
    links.new(info.outputs["Color"], split.inputs[0])
    a = nodes.new("ShaderNodeMath")
    a.operation = 'MULTIPLY'
    links.new(ball.outputs["Fac"], a.inputs[0])
    links.new(wisps.outputs["Result"], a.inputs[1])
    b = nodes.new("ShaderNodeMath")
    b.operation = 'MULTIPLY'
    links.new(a.outputs[0], b.inputs[0])
    links.new(split.outputs[0], b.inputs[1])
    links.new(b.outputs[0], volume.inputs["Density"])
    links.new(volume.outputs[0], out.inputs["Volume"])

    puff = bpy.data.meshes.new("hb_smoke_puff")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2 if detail else 1, radius=1.0)
    bm.to_mesh(puff)
    bm.free()
    puff.materials.append(material)
    heading = math.radians(toward)
    along = Vector((math.sin(heading), math.cos(heading), 0.0))
    count = 18 if detail else 10
    for i in range(count):
        s_ = i / (count - 1)
        r = 2.6 + 15.0 * s_ ** 0.85
        # out between the columns on the lee side, rising, then bending over downwind
        at = (source + along * (3.0 + length * s_)
              + Vector((0.0, 0.0, rise * (1.0 - (1.0 - s_) ** 2) + 4.0 * min(1.0, s_ * 6.0))))
        obj = lib.add(f"pharos_smoke_{i:02d}", puff, coll, loc=at,
                      rot=(rng.uniform(0, 6.28), rng.uniform(0, 6.28), rng.uniform(0, 6.28)),
                      scale=(r * 1.35, r, r * 0.8))
        density = 1.4 / r * (1.0 - 0.6 * s_)         # about the same opacity across each puff
        obj.color = (density, density, density, 1.0)


def build(ctx, coll, base):
    """Build the Pharos with its platform, ramp and rock. `base` is the rock top under the tower axis."""
    detail = int(ctx.detail)
    site = D.site
    height = site.pharos.height
    half = site.pharos.base_side / 2.0
    rng = random.Random(ctx.seed * 31 + 5)
    sea_drop = base[2] - site.sea_level             # rock top above the sea (about 6 m)

    _islet(coll, base, sea_drop, detail, ctx.seed + 3)

    # proportions as fractions of the height (Thiersch in outline; our invention in detail)
    # the podium ends on a course line, so every setback above meets a bed joint of the stone
    podium = round((base[2] + 0.055 * height) / COURSE) * COURSE - base[2]   # about 6 m
    lower = round(0.50 * height / BAND) * BAND       # about 55 m in bands of four courses
    middle = round(0.245 * height / BAND) * BAND     # about 27 m
    z = podium

    # the walled platform
    plat = Mesher()
    ph = 32.0
    plat.prism(4, ph + 1.2, ph, -sea_drop - 1.0, podium, rot=0.0)
    _parapet(plat, 4, ph, podium, 1.5, 0.9, 0.0, merlons=True, detail=detail)
    # the enclosure as a curtain of coursed masonry with towers, so that it reads in the low
    # light (invention, after the Hellenistic curtains and towers of Perge and Herakleia): a
    # plinth in the splash zone, two string courses and a cornice, towers at the corners and
    # half-way along three sides, two flanking the ramp on the fourth, each roofed
    foot = -sea_drop - 1.0

    def wall_at(z):                                  # the battered wall's apothem at height z
        return ph + 1.2 * (podium - z) / (podium - foot)

    plat.prism(4, ph + 2.6, ph + 2.2, foot, -sea_drop + 1.4)
    for zc in (-sea_drop + 4.6, podium - 3.4):
        a = wall_at(zc) + 0.24
        plat.prism(4, a, a, zc, zc + 0.34)
    plat.prism(4, ph + 0.45, ph + 0.45, podium - 0.6, podium)
    towers = [(sx * ph, sy * ph, 5.2, 5.2, 5.6) for sx in (-1, 1) for sy in (-1, 1)]
    towers += [(ph + 1.4, 0.0, 2.9, 4.6, 3.8), (0.0, ph + 1.4, 4.6, 2.9, 3.8), (0.0, -ph - 1.4, 4.6, 2.9, 3.8),
               (-ph - 1.4, 9.5, 2.9, 3.6, 3.8), (-ph - 1.4, -9.5, 2.9, 3.6, 3.8)]
    roofs = Mesher()
    for tx, ty, hx, hy, rise in towers:
        top = podium + rise
        plat.box(tx - hx - 0.3, tx + hx + 0.3, ty - hy - 0.3, ty + hy + 0.3, foot, -sea_drop + 1.6)
        plat.box(tx - hx, tx + hx, ty - hy, ty + hy, foot, top)
        plat.box(tx - hx - 0.25, tx + hx + 0.25, ty - hy - 0.25, ty + hy + 0.25, top - 0.45, top)
        plat.box(tx - hx - 0.2, tx + hx + 0.2, ty - hy - 0.2, ty + hy + 0.2, podium - 3.4, podium - 3.06)
        # each tower under a low hipped roof of tiles, as the Hellenistic towers of Messene and
        # Aigosthena are reconstructed (the merlons stay on the curtain between them)
        _hip_roof(roofs, tx, ty, hx + 0.45, hy + 0.45, top, 0.42)
    # the platform's walls take the same sea weathering as the tower, in the library's darker
    # limestone, with the wet band and the foam at the waterline
    _pale_stone("limestone_ashlar_sea", (0.36, 0.33, 0.28), **WEATHERED)
    sea_ashlar = harbour_weather.shore("limestone_ashlar_sea")
    lib.add("pharos_platform", plat.mesh("pharos_platform", sea_ashlar), coll,
            loc=base, rot=(0.0, 0.0, YAW))
    lib.add("pharos_platform_roofs", roofs.mesh("pharos_platform_roofs", materials.get("terracotta")), coll,
            loc=base, rot=(0.0, 0.0, YAW))

    walls = Mesher()
    trim = Mesher()
    door_band = 4
    streaks = Mesher()
    top, w_top = _lower_tier(walls, z, lower, half, half * 0.88, 2, door_band, rng, detail, streaks)
    door_z = z + door_band * BAND
    # cornice and terrace of the first tier
    trim.prism(4, w_top + 0.75, w_top + 0.75, top, top + 0.55, rot=0.0)
    trim.prism(4, w_top + 0.35, w_top + 0.75, top - 0.45, top, rot=0.0, caps=False)
    _parapet(trim, 4, w_top + 0.7, top + 0.55, 1.25, 0.6, 0.0, merlons=False, detail=detail)
    terrace = top + 0.55

    a0 = 0.30 * height * 0.3                         # apothem about 9.9 m
    a0 = min(a0, w_top - 3.6)
    a1 = a0 * 0.89
    oct_top = _octagon_tier(walls, terrace, middle, a0, a1, rng, detail)
    rot8 = math.pi / 8.0
    trim.prism(8, a1 + 0.6, a1 + 0.6, oct_top, oct_top + 0.5, rot=rot8)
    trim.prism(8, a1 + 0.2, a1 + 0.6, oct_top - 0.35, oct_top, rot=rot8, caps=False)
    _parapet(trim, 8, a1 + 0.55, oct_top + 0.5, 1.0, 0.45, rot8, merlons=False, detail=detail)
    z = oct_top + 0.5

    # the round lantern: drum, open ring of columns, entablature, conical roof
    segs = 32 if detail else 16
    remaining = height - z                           # about 20 m to the statue's head
    drum_h = 0.09 * remaining
    col_h = 0.34 * remaining
    ent_h = 0.055 * remaining
    roof_h = 0.15 * remaining
    ped_h = 0.06 * remaining
    statue_h = remaining - drum_h - col_h - ent_h - roof_h - ped_h
    r_drum = a1 * 0.62
    trim.prism(segs, r_drum, r_drum, z, z + drum_h, flat=False)
    z += drum_h
    column = lib.lathe("pharos_lantern_column",
                       [(0.62, 0.0), (0.62, 0.25), (0.46, 0.4), (0.44, col_h - 0.55), (0.6, col_h - 0.35),
                        (0.7, col_h - 0.2), (0.7, col_h)],
                       segments=12 if detail else 8, material=materials.get("marble_white"))
    ca, sa = math.cos(YAW), math.sin(YAW)
    for i in range(8):
        a = i * 2.0 * math.pi / 8 + math.pi / 8
        x, y = (r_drum - 0.8) * math.cos(a), (r_drum - 0.8) * math.sin(a)
        lib.add(f"pharos_lantern_column_{i}", column, coll,
                loc=(base[0] + ca * x - sa * y, base[1] + sa * x + ca * y, base[2] + z))
    z += col_h
    trim.prism(segs, r_drum, r_drum, z, z + ent_h, flat=False)
    z += ent_h
    trim.prism(segs, r_drum + 0.3, 0.9, z, z + roof_h, flat=False)
    z += roof_h
    trim.box(-1.3, 1.3, -1.3, 1.3, z - 0.2, z + ped_h)
    z += ped_h
    if len(streaks.bm.faces):
        lib.add("pharos_streaks", streaks.mesh("pharos_streaks", _stained_stone()), coll,
                loc=base, rot=(0.0, 0.0, YAW))
    lib.add("pharos_walls", walls.mesh("pharos_walls", _white_stone()), coll,
            loc=base, rot=(0.0, 0.0, YAW))
    # the trim's marble gets the lantern's soot, so it takes a copy of the shared material
    marble = bpy.data.materials.get("hb_marble_white_pharos")
    if marble is None:
        marble = materials.get("marble_white").copy()
        marble.name = "hb_marble_white_pharos"
    lib.add("pharos_trim", trim.mesh("pharos_trim", marble), coll,
            loc=base, rot=(0.0, 0.0, YAW))

    figure = _figure("pharos_figure", materials.get("bronze"), detail)
    lib.add("pharos_statue", figure, coll, loc=(base[0], base[1], base[2] + z),
            rot=(0.0, 0.0, YAW - math.pi / 2), scale=(statue_h, statue_h, statue_h))
    # Tritons at the corners of the first terrace (after the coins)
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        x, y = sx * (w_top + 0.4), sy * (w_top + 0.4)
        lib.add(f"pharos_triton_{i}", figure, coll,
                loc=(base[0] + ca * x - sa * y, base[1] + sa * x + ca * y, base[2] + terrace + 1.25),
                rot=(0.0, 0.0, YAW + math.atan2(sy, sx) - math.pi / 2), scale=(4.2, 4.2, 4.2))

    # the royal colossi on the court before the face that looks to the harbour mouth
    granite = materials.get("granite_red")
    for k, queen in ((-1, True), (1, False)):
        mesh = _colossus("pharos_colossus_" + ("queen" if queen else "king"), granite, detail, queen)
        x, y = k * 7.5, -(half + 8.0)
        lib.add(f"pharos_colossus_{k}", mesh, coll,
                loc=(base[0] + ca * x - sa * y, base[1] + sa * x + ca * y, base[2] + podium),
                rot=(0.0, 0.0, YAW), scale=(12.5, 12.5, 12.5))

    # the fire in the lantern
    fire = Mesher()
    fire_z = z - ped_h - roof_h - ent_h - col_h
    # the fire burns in a bronze brazier on a stone hearth, raised so that it shows between
    # the columns from the water below; tongues of flame of different heights
    hearth = Mesher()
    hearth.prism(8, 1.5, 1.5, fire_z, fire_z + 0.7, rot=math.pi / 8.0)
    lib.add("pharos_hearth", hearth.mesh("pharos_hearth", marble), coll, loc=base,
            rot=(0.0, 0.0, YAW))
    brazier = Mesher()
    brazier.prism(12, 1.2, 1.75, fire_z + 0.7, fire_z + 1.3, flat=False)
    lib.add("pharos_brazier", brazier.mesh("pharos_brazier", materials.get("bronze")), coll, loc=base,
            rot=(0.0, 0.0, YAW))
    # soot from the fire on the lantern, its columns and the top of the drum, in drifts
    for stone in (_white_stone(), marble):
        harbour_weather.soot(stone, base[2] + fire_z - 16.0, base[2] + fire_z + 1.5)
    fire_z += 1.2
    for i in range(9):
        a = i * 2.4
        r = 0.25 + 0.75 * ((i * 37) % 9) / 8.0
        fire.prism(5, 0.95 - 0.06 * i, 0.06, fire_z, fire_z + 2.2 + 0.7 * ((i * 5) % 4), cx=r * math.cos(a),
                   cy=r * math.sin(a), rot=a, flat=False)
    lib.add("pharos_fire", fire.mesh("pharos_fire", materials.get("flame")), coll, loc=base, rot=(0.0, 0.0, YAW))
    if ctx.shot.get("smoke") and ctx.preset.volumes and not ctx.clay:
        _smoke(coll, Vector((base[0], base[1], base[2] + fire_z + 2.5)), detail, rng)

    _ramp(coll, base, door_z, (-1.0, 0.0, 0.0), half - (half - w_top) * door_band / max(1, round(lower / BAND) - 1), 78.0, detail)
    print(f"[harbour] Pharos: {height:.0f} m to the statue's head; podium {podium:.1f}, square tier "
          f"{lower:.1f}, octagon {middle:.1f}, lantern top {base[2] + z:.1f} m")
