"""Ships of the Great Harbour, and the deck of the visitor's own ship.

Owner: the harbour session.

Evidence and analogy: Hellenistic merchantmen were broad, round-sterned hulls of 20 to
30 m with one mast, a square sail on a yard, a goose-neck sternpost and two steering
oars (the Kyrenia wreck, 4th century BCE; ship graffiti from Delos and Alexandria).
War galleys were long and low with a bronze ram, an outrigger for the oars and a curved
sternpost (the Athlit ram; Olympias as a modern trireme reconstruction). Invention:
every size and line here, the moorings and the ship under sail.

Moored ships are instances of a few hull meshes. The visitor's ship is built around the
shot's camera: its bow with the stem post, the bow rails, the forestay and a coil of rope,
kept in the frame's lower left.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

from .. import lib, materials
from ..config import D
from . import harbour_weather
from .harbour_masonry import Mesher


def _hull(name, length, beam, depth, draft, sheer_bow, sheer_stern, fullness, material, detail):
    """A closed hull lofted from cross sections. x runs stern (0) to bow (length); z = 0 is the waterline."""
    stations = 28 if detail else 16
    around = 14 if detail else 8
    bm = bmesh.new()
    rings = []
    for i in range(stations + 1):
        s = i / stations
        # half-breadth: full amidships, fine at the ends
        b = beam / 2 * (math.sin(math.pi * s) ** fullness)
        b = max(b, 0.02)
        keel = -draft * (1.0 - abs(2 * s - 1) ** 6)
        top = depth - draft + (sheer_bow if s > 0.5 else sheer_stern) * (abs(2 * s - 1) ** 2.2)
        ring = []
        for k in range(around + 1):
            phi = math.pi * k / around                    # 0 port gunwale, pi starboard gunwale
            side = -math.cos(phi)
            down = math.sin(phi)
            y = side * b * (1.0 - 0.25 * down ** 6)
            z = top + (keel - top) * (down ** 0.65)
            ring.append(bm.verts.new((s * length, y, z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(around):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    # deck: close each section across the top
    for a, b in zip(rings, rings[1:]):
        bm.faces.new((a[around], a[0], b[0], b[around]))
    for cap in (list(reversed(rings[0])), rings[-1]):
        try:
            bm.faces.new(cap)
        except ValueError:
            pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return lib.finish(bm, name, material, smooth_angle=40.0)


def _tube(m, points, radius, sides=6):
    """A tube along a polyline (sternposts, spars)."""
    for p0, p1 in zip(points, points[1:]):
        p0, p1 = Vector(p0), Vector(p1)
        axis = p1 - p0
        length = axis.length
        if length < 1e-6:
            continue
        rot = axis.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        mat = Matrix.Translation(p0) @ rot
        ring0, ring1 = [], []
        for i in range(sides):
            a = 2 * math.pi * i / sides
            ring0.append(mat @ Vector((radius * math.cos(a), radius * math.sin(a), 0.0)))
            ring1.append(mat @ Vector((radius * math.cos(a), radius * math.sin(a), length)))
        for i in range(sides):
            j = (i + 1) % sides
            m.quad(ring0[i], ring0[j], ring1[j], ring1[i])


def _resample(points, step):
    """The polyline through `points` with no segment longer than `step`."""
    pts = [Vector(p) for p in points]
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        k = max(1, int(math.ceil((b - a).length / step)))
        out.extend(a.lerp(b, j / k) for j in range(1, k + 1))
    return out


def _frames(pts):
    """Parallel-transport frames (tangent, normal, binormal) along a polyline, so a swept
    section never twists on its own."""
    n = len(pts)
    tangents = []
    for i in range(n):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]
        tangents.append(t.normalized() if t.length > 1e-9 else Vector((0.0, 0.0, 1.0)))
    t0 = tangents[0]
    ref = Vector((0.0, 0.0, 1.0)) if abs(t0.z) < 0.9 else Vector((1.0, 0.0, 0.0))
    nrm = (ref - t0 * ref.dot(t0)).normalized()
    frames = []
    for i, t in enumerate(tangents):
        if i:
            prev = tangents[i - 1]
            axis = prev.cross(t)
            if axis.length > 1e-9:
                nrm = Matrix.Rotation(prev.angle(t), 3, axis.normalized()) @ nrm
            nrm = (nrm - t * nrm.dot(t)).normalized()
        frames.append((t, nrm, t.cross(nrm)))
    return frames


def _sweep(m, centres, frames, radius, sides):
    """A smooth tube: rings around `centres` in the planes of `frames`, sharing vertices."""
    bm = m.bm
    rings = []
    for c, (_, nrm, bi) in zip(centres, frames):
        rings.append([bm.verts.new(c + (nrm * math.cos(2.0 * math.pi * i / sides)
                                        + bi * math.sin(2.0 * math.pi * i / sides)) * radius)
                      for i in range(sides)])
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))


def _rope(m, points, radius, detail, lay=3.4):
    """Laid rope along a polyline: three strands twisted right-handed round the path, one
    turn every `lay` diameters, each a smooth tube. Drafts get a plain round line."""
    if not detail:
        pts = _resample(points, radius * 8.0)
        _sweep(m, pts, _frames(pts), radius, 6)
        return
    pitch = lay * 2.0 * radius
    pts = _resample(points, pitch / 10.0)
    frames = _frames(pts)
    along = [0.0]
    for a, b in zip(pts, pts[1:]):
        along.append(along[-1] + (b - a).length)
    for k in range(3):
        centres = []
        for p, (_, nrm, bi), s_ in zip(pts, frames, along):
            phi = 2.0 * math.pi * (k / 3.0 + s_ / pitch)
            centres.append(p + (nrm * math.cos(phi) + bi * math.sin(phi)) * (0.56 * radius))
        _sweep(m, centres, frames, 0.5 * radius, 6)


def _rope_material():
    """Tarred hemp: the library's rope recipe, darker (albedo about 0.28) and a little less
    rough, registered here until the materials team has it."""
    from ..materials import library
    name = "rope_tarred"
    if name not in materials.PALETTE:
        colour = (0.31, 0.26, 0.19)
        materials.PALETTE[name] = (colour, 0.85, 0.0)
        if name not in library.RECIPES:
            library.RECIPES[name] = dict(library.RECIPES["rope"], target=colour, rough=0.85)
    return materials.get(name)


def _sail_material():
    """Linen against the light. At dawn a sail is often seen from its shaded side, and single
    linen lets a quarter to a third of the light through, so a sail with the sun behind it
    glows warm instead of reading as a dark board; the sewn bands and the brail lines, where
    the cloth is doubled, stay darker. A variant of the library's linen (observation, not
    evidence; the grid of bands and brails is on the ship graffiti of Delos)."""
    material = bpy.data.materials.get("hb_sail_linen")
    if material is not None:
        return material
    base = materials.get("linen")
    out, surface = harbour_weather._surface(base)
    if out is None:
        return base
    material = base.copy()
    material.name = "hb_sail_linen"
    out, surface = harbour_weather._surface(material)
    g = harbour_weather._Into(material)
    x, y, z = g.split(g.obj())
    seam = g.math('MAXIMUM', g.smooth(0.12, 0.04, g.edge(z, 1.1)), g.smooth(0.12, 0.04, g.edge(y, 1.6)))
    blot = g.noise(g.obj(), 0.4, detail=2.0)
    through = g.mul(g.madd(seam, -0.6, 1.0), g.madd(blot, 0.2, 0.28))
    glow = g.node("ShaderNodeBsdfTranslucent")
    g.set(glow, "Color", (0.92, 0.78, 0.55))
    g.links.new(harbour_weather._mix(g, surface, glow.outputs[0], through), out.inputs["Surface"])
    return material


def _wake(name, length, beam, fullness, height, detail, oars=None):
    """Foam a hull under way throws up: the bow wave standing against each bow and spreading
    aft on the water, the broken water of the wake astern, and with `oars` (a list of blade
    positions) a splash where each blade bites. `height` is the bow wave's crest, about
    V^2 / 2g (0.3 m at 4 knots)."""
    m = Mesher()
    n = 8 if detail else 4
    for sgn in (-1.0, 1.0):
        rows = []
        for i in range(n + 1):
            t = i / n                                   # 0 at the stem, 1 a fifth of the length aft
            s = 1.0 - 0.2 * t
            b = max(beam / 2 * math.sin(math.pi * s) ** fullness, 0.05)
            crest = height * (1.0 - t) ** 0.6
            spread = (0.25 + 2.0 * t) * (0.6 + 2.0 * height)
            x = s * length + 0.3 * (1.0 - t)
            rows.append([(x, sgn * (b + 0.02), 0.9 * crest), (x - 0.15 * spread, sgn * (b + 0.4 * spread), 0.5 * crest),
                         (x - 0.3 * spread, sgn * (b + spread), 0.03)])
        for r0, r1 in zip(rows, rows[1:]):
            for k in range(2):
                m.quad(r0[k], r1[k], r1[k + 1], r0[k + 1])
    w0 = beam * 0.3
    m.quad((0.8, -w0, 0.04), (0.8, w0, 0.04), (-length * 0.7, w0 * 2.4, 0.03), (-length * 0.7, -w0 * 2.4, 0.03))
    for (x, y) in (oars or ()):
        r = 0.55
        ring = [(x + r * math.cos(2 * math.pi * k / 6), y + r * 0.7 * math.sin(2 * math.pi * k / 6), 0.05)
                for k in range(6)]
        m.poly(ring)
    return m.mesh(f"{name}_foam", harbour_weather.foam())


def merchantman(detail, length=24.0, under_sail=False, name="hb_merchant"):
    """Hull, deckhouse, goose-neck sternpost, steering oars, mast, yard and sail."""
    beam, depth, draft = length * 0.31, length * 0.15, length * 0.085
    hull = _hull(f"{name}_hull", length, beam, depth, draft, 1.0, 1.8, 0.55, materials.get("wood_dark"), detail)
    gear = Mesher()
    deck = depth - draft
    # sternpost curling up and forward like a goose neck
    pts = [(0.3, 0.0, deck + 0.4), (-0.4, 0.0, deck + 2.0), (-0.3, 0.0, deck + 3.4), (0.4, 0.0, deck + 4.2),
           (1.1, 0.0, deck + 4.0)]
    _tube(gear, pts, 0.22, 6)
    # stem
    _tube(gear, [(length - 0.2, 0.0, deck + 0.2), (length + 0.5, 0.0, deck + 1.9)], 0.18, 6)
    # deckhouse aft
    gear.box(length * 0.08, length * 0.24, -beam * 0.22, beam * 0.22, deck, deck + 1.8)
    # steering oars on both quarters
    for sgn in (-1, 1):
        _tube(gear, [(length * 0.12, sgn * beam * 0.42, deck + 1.2), (length * 0.0, sgn * beam * 0.52, -draft * 1.1)], 0.1, 5)
        gear.oriented_box((length * 0.005, sgn * beam * 0.52, -draft * 0.9), (0.9, 0.05, 0.28), 0.0)
    mast_x = length * 0.48
    mast_h = length * 0.62
    spars = Mesher()
    _tube(spars, [(mast_x, 0.0, deck - 0.5), (mast_x, 0.0, deck + mast_h)], 0.2, 8)
    yard_len = length * 0.72
    sail = Mesher()
    if under_sail:
        # square sail, bellied forward, braced a little
        rows, cols = (6, 10) if detail else (3, 6)
        top, bottom = deck + mast_h - 0.6, deck + 2.2
        for r in range(rows):
            for c in range(cols):
                def p(rr, cc):
                    u = (cc / cols - 0.5) * yard_len
                    v = rr / rows
                    z = top + (bottom - top) * v
                    belly = 1.6 * math.sin(math.pi * cc / cols) * math.sin(math.pi * (0.15 + 0.85 * v))
                    return (mast_x + 0.4 + belly, u, z)
                sail.quad(p(r, c), p(r, c + 1), p(r + 1, c + 1), p(r + 1, c))
        _tube(spars, [(mast_x + 0.3, -yard_len / 2, deck + mast_h - 0.6), (mast_x + 0.3, yard_len / 2, deck + mast_h - 0.6)], 0.14, 6)
    else:
        # sail furled on the yard: a fat roll of linen
        z = deck + mast_h - 1.0
        _tube(spars, [(mast_x + 0.3, -yard_len / 2, z), (mast_x + 0.3, yard_len / 2, z)], 0.12, 6)
        _tube(sail, [(mast_x + 0.3, -yard_len * 0.46, z - 0.25), (mast_x + 0.3, yard_len * 0.46, z - 0.25)], 0.42, 8)
    # forestay and backstay as thin lines
    _tube(spars, [(length + 0.3, 0.0, deck + 1.6), (mast_x, 0.0, deck + mast_h - 0.2)], 0.035, 4)
    _tube(spars, [(0.6, 0.0, deck + 3.8), (mast_x, 0.0, deck + mast_h - 0.2)], 0.035, 4)
    meshes = (hull, gear.mesh(f"{name}_gear", materials.get("wood_oak")),
              spars.mesh(f"{name}_spars", materials.get("wood_dark")),
              sail.mesh(f"{name}_sail", _sail_material() if under_sail else materials.get("linen")))
    if under_sail:
        meshes += (_wake(name, length, beam, 0.55, 0.3, detail),)
    return meshes


def galley(detail, length=38.0, name="hb_galley", oars=False):
    """A war galley at rest, or with `oars` run out and dipping, as when it is rowed."""
    beam, depth, draft = 5.2, 2.5, 1.1
    hull = _hull(f"{name}_hull", length, beam, depth, draft, 0.8, 2.2, 0.35, materials.get("wood_dark"), detail)
    gear = Mesher()
    deck = depth - draft
    # outrigger boxes along both sides
    for sgn in (-1, 1):
        gear.box(length * 0.18, length * 0.82, sgn * beam * 0.5, sgn * (beam * 0.5 + 0.9), deck - 0.6, deck - 0.1)
    # ram at the bow, at the waterline
    _tube(gear, [(length - 0.6, 0.0, -0.1), (length + 2.2, 0.0, -0.15)], 0.35, 6)
    # curved sternpost (aphlaston)
    pts = [(0.4, 0.0, deck), (-0.6, 0.0, deck + 1.6), (-0.4, 0.0, deck + 3.0), (0.6, 0.0, deck + 3.6)]
    _tube(gear, pts, 0.2, 6)
    # a deck canopy rail
    gear.box(length * 0.2, length * 0.8, -0.3, 0.3, deck, deck + 0.5)
    blades = []
    if oars:
        # one bank of oars a side from the outriggers, swept aft, blades just under the water
        n = 22 if detail else 12
        for sgn in (-1, 1):
            for i in range(n):
                x = length * (0.2 + 0.6 * i / (n - 1))
                _tube(gear, [(x, sgn * (beam * 0.5 + 0.8), deck - 0.35), (x - 1.4, sgn * (beam * 0.5 + 6.4), -0.3)],
                      0.06, 4)
                blades.append((x - 1.3, sgn * (beam * 0.5 + 6.0)))
    spars = Mesher()
    _tube(spars, [(length * 0.55, 0.0, deck - 0.3), (length * 0.55, 0.0, deck + 13.0)], 0.17, 8)
    _tube(spars, [(length * 0.55 + 0.25, -7.0, deck + 12.2), (length * 0.55 + 0.25, 7.0, deck + 12.2)], 0.11, 6)
    sail = Mesher()
    _tube(sail, [(length * 0.55 + 0.25, -6.4, deck + 11.9), (length * 0.55 + 0.25, 6.4, deck + 11.9)], 0.34, 8)
    meshes = (hull, gear.mesh(f"{name}_gear", materials.get("wood_oak")),
              spars.mesh(f"{name}_spars", materials.get("wood_dark")),
              sail.mesh(f"{name}_sail", materials.get("linen")))
    if oars:
        meshes += (_wake(name, length, beam, 0.35, 0.45, detail, oars=blades),)
    return meshes


def boat(detail, length=7.0, name="hb_boat", sail=False, oars=False):
    """A small open boat; with `sail`, a short mast and a little square sail set on a yard;
    with `oars`, two pairs of oars out."""
    hull = _hull(f"{name}_hull", length, 2.2, 1.1, 0.4, 0.3, 0.4, 0.6, materials.get("wood_oak"), detail)
    if oars:
        gear = Mesher()
        for x in (length * 0.38, length * 0.6):
            for sgn in (-1, 1):
                _tube(gear, [(x, sgn * 0.95, 0.75), (x - 0.7, sgn * 3.6, -0.15)], 0.04, 4)
        return (hull, gear.mesh(f"{name}_oars", materials.get("wood_oak")), _wake(name, length, 2.2, 0.6, 0.12, detail))
    if not sail:
        return (hull,)
    spars = Mesher()
    cloth = Mesher()
    deck = 1.1 - 0.4
    mx = length * 0.42
    _tube(spars, [(mx, 0.0, deck - 0.3), (mx, 0.0, deck + 5.2)], 0.06, 6)
    _tube(spars, [(mx + 0.12, -1.9, deck + 4.9), (mx + 0.12, 1.9, deck + 4.9)], 0.045, 5)
    rows, cols = (4, 6) if detail else (2, 4)
    for r in range(rows):
        for c in range(cols):
            def p(rr, cc):
                u = (cc / cols - 0.5) * 3.6
                v = rr / rows
                belly = 0.35 * math.sin(math.pi * cc / cols) * math.sin(math.pi * (0.1 + 0.9 * v))
                return (mx + 0.18 + belly, u, deck + 4.8 + (1.2 - 4.8) * v)
            cloth.quad(p(r, c), p(r, c + 1), p(r + 1, c + 1), p(r + 1, c))
    return (hull, spars.mesh(f"{name}_spars", materials.get("wood_dark")),
            cloth.mesh(f"{name}_sail", _sail_material()), _wake(name, length, 2.2, 0.6, 0.15, detail))


def _place(prefix, meshes, coll, loc, heading, sea):
    for k, mesh in enumerate(meshes):
        lib.add(f"{prefix}_{k}", mesh, coll, loc=(loc[0], loc[1], sea), rot=(0.0, 0.0, heading))


def build(ctx, coll, at):
    """Moored and anchored ships, one ship under sail ahead of the visitor's."""
    detail = int(ctx.detail)
    sea = D.site.sea_level
    rng = random.Random(ctx.seed * 13 + 1)
    kinds = [merchantman(detail, 24.0, name="hb_merchant_a"), merchantman(detail, 19.0, name="hb_merchant_b"),
             galley(detail, 38.0, name="hb_galley_a"), boat(detail, 7.0, name="hb_boat_a")]
    count = 0
    # alongside the quay, heading along it; the landing itself is kept free for our ship
    x = -720.0
    while x < 1380.0:
        kind = rng.choices((0, 1, 2, 3), weights=(4, 4, 2, 2))[0]
        length = (24.0, 19.0, 40.0, 7.0)[kind]
        beam = (7.4, 5.9, 7.0, 2.2)[kind]
        if abs(x + length / 2) > 60.0 and rng.random() < 0.8:
            heading = 0.0 if rng.random() < 0.5 else math.pi
            cx = x + (0.0 if heading == 0.0 else length)
            _place(f"hb_moored_{count}", kinds[kind], coll, (cx, at.quay - beam / 2 - 0.8), heading, sea)
            count += 1
            # sometimes a second ship moored outside the first
            if kind in (0, 1) and rng.random() < 0.35:
                _place(f"hb_moored_{count}", kinds[1], coll, (cx + rng.uniform(-3, 3), at.quay - beam - 6.5), heading, sea)
                count += 1
        x += length + rng.uniform(3.0, 14.0)
    # anchored in the harbour, all swung to the morning breeze from the north-west
    for i in range(18 if detail else 9):
        px = rng.uniform(-650.0, 1100.0)
        py = rng.uniform(at.quay - 1050.0, at.quay - 140.0)
        if abs(px) < 120.0 and py > at.quay - 400.0:
            continue
        kind = rng.choices((0, 1, 2, 3), weights=(3, 3, 2, 3))[0]
        heading = math.radians(-100.0 + rng.uniform(-12.0, 12.0))
        _place(f"hb_anchored_{i}", kinds[kind], coll, (px, py), heading, sea)
        count += 1
    # in the royal harbour under the cape
    for i in range(6):
        _place(f"hb_royal_{i}", kinds[2], coll, (-740.0 + i * 3.0, at.quay - 120.0 - i * 60.0),
               math.radians(-95.0), sea)
        count += 1
    # fishing boats coming in at dawn, outside the mouth (two of them cross the glitter path)
    skiff = boat(detail, 7.5, name="hb_skiff", sail=True)
    for i, (px, py, hd) in enumerate(((500.0, -1982.0, 95.0), (770.6, -1816.3, 100.0), (560.0, -2080.0, 120.0),
                                      (-420.0, -1880.0, 75.0))):
        _place(f"hb_skiff_{i}", skiff, coll, (px, py), math.radians(hd), sea)
        count += 1
    # a merchantman under sail, entering the harbour mouth ahead of us
    sailing = merchantman(detail, 26.0, under_sail=True, name="hb_merchant_sail")
    _place("hb_sailing", sailing, coll, (-60.0, at.quay - 1330.0), math.radians(70.0), sea)
    # another, nearer, running before the north-westerly for the mouth: in S1 it stands dark
    # in the glitter of the sunrise, its linen sail lit through from behind
    _place("hb_sailing_near", sailing, coll, (77.7, -1831.0), math.radians(115.0), sea)
    # the harbour at work in S1, looking east along Pharos island to the tower and the mouth:
    # merchantmen under sail making for the mouth, a galley under oar going out side-on, a
    # boat rowing close by, one ship moored at the quay on the island under the tower, and
    # behind the island the masts of ships under sail, at anchor and under oar in the harbour
    rowed_galley = galley(detail, 38.0, name="hb_galley_oars", oars=True)
    rowed = boat(detail, 7.0, name="hb_boat_oars", oars=True)
    work = ((sailing, (374.0, -1677.0), 90.0), (rowed_galley, (117.0, -1488.0), 240.0),
            (sailing, (-51.0, -1448.5), 200.0), (kinds[0], (-267.0, -1348.0), -100.0),
            (kinds[1], (-386.0, -1156.0), -96.0), (kinds[0], (-581.0, -1091.0), -104.0),
            (rowed, (655.4, -1815.9), -110.0), (rowed_galley, (-120.0, -1250.0), 170.0),
            (rowed_galley, (-3.9, -1694.1), -101.7))
    for i, (meshes, (px, py), hd) in enumerate(work):
        _place(f"hb_work_{i}", meshes, coll, (px, py), math.radians(hd), sea)
    count += len(work)
    _place("hb_island_moored", kinds[0], coll, (613.0, -1763.6), math.radians(-9.0), sea)
    count += 1
    # more of the harbour at work in S1: a big grain ship under sail rounding the island's
    # corner for the mouth (its sail square to us, against the light), a smaller merchantman
    # and a boat moored ahead of the first at the island quay, a lighter rowing in to them,
    # and two sails far out, one of them dark on the sun's glitter
    grain = merchantman(detail, 34.0, under_sail=True, name="hb_grain_ship")
    more = ((grain, (351.0, -1715.9), 145.0), (kinds[1], (535.0, -1750.0), -9.0), (kinds[3], (585.0, -1758.0), -9.0),
            (rowed, (746.0, -1825.9), 160.0), (sailing, (-1410.7, -1637.7), 120.0), (sailing, (-1022.8, -1810.4), 16.0))
    for i, (meshes, (px, py), hd) in enumerate(more):
        _place(f"hb_more_{i}", meshes, coll, (px, py), math.radians(hd), sea)
    count += len(more)
    print(f"[harbour] ships: {count + 2}")


# the cap rail's section: (outboard of the deck edge, above the rail line), chamfered on top
RAIL = ((-0.06, -0.05), (-0.06, 0.064), (-0.054, 0.07), (0.074, 0.07), (0.08, 0.064), (0.08, -0.05))


def foreground(ctx, coll):
    """The visitor's ship: its bow, seen from the starboard side of the foredeck.

    Built in the camera's frame so the bow stays in the lower left whatever camera the lead
    sets. The visitor stands half a metre inboard of the starboard rail and looks along the
    heading: the stem post with a coil of rope hung on it, the open bow rails on their
    stanchions closing to it over the foredeck, and the forestay rising from the stem head
    to the masthead behind. Optional shot keys: deck.turn (degrees the view is
    turned to starboard of the heading, default 0), deck.side (m from the centre line to
    the eye, default 3.0), deck.stem (m from the eye forward to the stem, default 7.5),
    deck.show.
    """
    cam = ctx.shot.camera
    cx, cy, cz = (float(v) for v in cam.pos)
    lx, ly, _ = (float(v) for v in cam.look_at)
    yaw = math.atan2(lx - cx, ly - cy)                  # view direction, from +Y towards +X
    opts = ctx.shot.get("deck", {})
    turn = math.radians(float(opts.get("turn", 0.0)))
    side = float(opts.get("side", 3.0))
    length = float(opts.get("stem", 7.5))
    eye = D.visitor.eye_height
    detail = int(ctx.detail)
    heading = yaw - turn
    breadth, sheer, bulwark, freeboard = 3.5, 0.25, 0.95, 1.9
    aft = -7.0
    n = 32 if detail else 16
    # stations closer together towards the stem, where the rails curve
    xs = [aft + (length - 0.04 - aft) * math.sin(0.5 * math.pi * i / n) for i in range(n + 1)]

    def half(x):                                       # half-breadth of the deck edge
        t = min(1.0, max(0.0, x / length))
        return breadth * (1.0 - t * t) ** 0.55

    def deck_z(x):                                     # the deck rises towards the bow
        return sheer * max(0.0, x / length) ** 2

    hull, timber, rope = Mesher(), Mesher(), Mesher()
    wash = 0.3                                         # a low washboard; above it the rail is open
    for a, b in zip(xs[:-1], xs[1:]):
        ha, hb, za, zb = half(a), half(b), deck_z(a), deck_z(b)
        hull.quad((a, -ha, za), (b, -hb, zb), (b, hb, zb), (a, ha, za))
        for sgn in (-1.0, 1.0):
            ia, ib = sgn * ha, sgn * hb
            oa, ob = sgn * (ha + 0.07), sgn * (hb + 0.07)
            wa, wb = za + wash, zb + wash
            hull.quad((a, ia, za), (b, ib, zb), (b, ib, wb), (a, ia, wa))          # washboard, inside
            hull.quad((a, ia, wa), (b, ib, wb), (b, ob, wb), (a, oa, wa))          # and its top
            hull.quad((a, oa, wa), (b, ob, wb), (b, ob * 0.86, -freeboard - 0.4),  # planking to the water
                      (a, oa * 0.86, -freeboard - 0.4))
            # the cap rail on its stanchions, 14 by 12 cm, its upper arrises worn to a 6 mm chamfer
            ta, tb = za + bulwark, zb + bulwark
            for (py0, pz0), (py1, pz1) in zip(RAIL, RAIL[1:] + RAIL[:1]):
                timber.quad((a, sgn * (ha + py0), ta + pz0), (b, sgn * (hb + py0), tb + pz0),
                            (b, sgn * (hb + py1), tb + pz1), (a, sgn * (ha + py1), ta + pz1))
    # deck seams, payed with pitch, running fore and aft and cut off by the curving sides
    if detail:
        y = -breadth + 0.11
        while y < breadth - 0.05:
            for a, b in zip(xs[:-1], xs[1:]):
                if abs(y) + 0.06 < min(half(a), half(b)):
                    za, zb = deck_z(a) + 0.003, deck_z(b) + 0.003
                    timber.quad((a, y - 0.007, za), (b, y - 0.007, zb), (b, y + 0.007, zb), (a, y + 0.007, za))
            y += 0.22
    # stanchions carrying the rail, the frames' heads run up through the washboard
    x = aft + 0.4
    while x < length - 0.9:
        h, z = half(x), deck_z(x)
        timber.box(x - 0.05, x + 0.05, h - 0.06, h + 0.04, z, z + bulwark - 0.05)
        timber.box(x - 0.05, x + 0.05, -h - 0.04, -h + 0.06, z, z + bulwark - 0.05)
        x += 0.8
    # the stem post, raking forward and rising well above the rails
    head = deck_z(length) + bulwark + 1.0
    stem = Mesher()
    path = _resample([(length - 0.5, 0.0, -freeboard - 0.6), (length - 0.1, 0.0, -freeboard + 0.4),
                      (length + 0.12, 0.0, 0.3), (length + 0.2, 0.0, head - 1.1), (length + 0.17, 0.0, head - 0.4),
                      (length + 0.1, 0.0, head)], 0.08)
    _sweep(stem, path, _frames(path), 0.11, 12 if detail else 6)
    # the forestay from the stem head aft and up to the masthead
    _rope(rope, [(length + 0.05, 0.0, head - 0.15), (-2.5, 0.0, 14.5)], 0.024, detail)
    # a coil of rope hung on a peg on the stem's after face: seven turns falling from the peg,
    # each a little longer and turned a little further than the last, so they fan out at the
    # bottom and every turn shows; a seizing gathers them at the top and the end hangs free
    peg = Vector((length - 0.12, 0.0, deck_z(length) + bulwark + 0.55))
    timber.box(peg.x - 0.16, peg.x + 0.02, -0.025, 0.025, peg.z - 0.025, peg.z + 0.025)
    rng = random.Random(ctx.seed * 7 + 1)
    m = 28 if detail else 14
    turns = 7
    for k in range(turns):
        fan = math.radians(-24.0 + 48.0 * k / (turns - 1) + rng.uniform(-4.0, 4.0))
        across = Vector((math.sin(fan) * 0.35, math.cos(fan), 0.0))   # mostly athwartships
        rx = rng.uniform(0.17, 0.22)
        drop = 0.52 + 0.03 * k + rng.uniform(-0.03, 0.03)
        top = peg + Vector((-0.04 - 0.018 * k, 0.0, -0.02))
        pts = []
        for j in range(m + 1):
            a = 2.0 * math.pi * j / m
            sag = (1.0 - math.cos(a)) / 2.0
            pts.append(top + across * (math.sin(a) * rx * (0.35 + 0.65 * sag ** 0.5))
                       + Vector((0.0, 0.0, -drop * sag)))
        _rope(rope, pts, 0.017, detail)
    seize = peg + Vector((-0.1, 0.0, -0.07))
    _rope(rope, [seize + Vector((0.0, 0.06 * math.cos(a), 0.06 * math.sin(a))) for a in
                 [2.0 * math.pi * j / 16 for j in range(17)]], 0.009, detail)
    tail = [peg + Vector((-0.06, 0.04, -0.06)), peg + Vector((-0.08, 0.07, -0.45)),
            peg + Vector((-0.05, 0.05, -0.85)), peg + Vector((-0.09, 0.08, -1.1))]
    _rope(rope, tail, 0.017, detail)

    ch, sh = math.cos(heading), math.sin(heading)
    port = Vector((-ch, sh, 0.0))
    origin = Vector((cx, cy, cz - eye)) + port * side
    rot = math.atan2(ch, sh)
    # the deck has its own collection and name prefix, so the film can carry it with the camera
    deck = lib.collection("harbour_deck")
    for name, mesher, mat, smooth in (("deck_hull", hull, materials.get("wood_oak"), None),
                                      ("deck_timber", timber, materials.get("wood_dark"), None),
                                      ("deck_stem", stem, materials.get("wood_dark"), 50.0),
                                      ("deck_rope", rope, _rope_material(), 70.0)):
        lib.add(name, mesher.mesh(name, mat, smooth=smooth), deck, loc=origin, rot=(0.0, 0.0, rot))
