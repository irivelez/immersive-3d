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
from mathutils import Matrix, Vector

from .. import lib, materials
from ..config import D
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
    return (hull, gear.mesh(f"{name}_gear", materials.get("wood_oak")),
            spars.mesh(f"{name}_spars", materials.get("wood_dark")),
            sail.mesh(f"{name}_sail", materials.get("linen")))


def galley(detail, length=38.0, name="hb_galley"):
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
    spars = Mesher()
    _tube(spars, [(length * 0.55, 0.0, deck - 0.3), (length * 0.55, 0.0, deck + 13.0)], 0.17, 8)
    _tube(spars, [(length * 0.55 + 0.25, -7.0, deck + 12.2), (length * 0.55 + 0.25, 7.0, deck + 12.2)], 0.11, 6)
    sail = Mesher()
    _tube(sail, [(length * 0.55 + 0.25, -6.4, deck + 11.9), (length * 0.55 + 0.25, 6.4, deck + 11.9)], 0.34, 8)
    return (hull, gear.mesh(f"{name}_gear", materials.get("wood_oak")),
            spars.mesh(f"{name}_spars", materials.get("wood_dark")),
            sail.mesh(f"{name}_sail", materials.get("linen")))


def boat(detail, length=7.0, name="hb_boat", sail=False):
    """A small open boat; with `sail`, a short mast and a little square sail set on a yard."""
    hull = _hull(f"{name}_hull", length, 2.2, 1.1, 0.4, 0.3, 0.4, 0.6, materials.get("wood_oak"), detail)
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
            cloth.mesh(f"{name}_sail", materials.get("linen")))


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
    for i, (px, py, hd) in enumerate(((500.0, -1982.0, 95.0), (286.0, -1795.0, 60.0), (707.0, -1795.0, 120.0),
                                      (-420.0, -1880.0, 75.0))):
        _place(f"hb_skiff_{i}", skiff, coll, (px, py), math.radians(hd), sea)
        count += 1
    # a merchantman under sail, entering the harbour mouth ahead of us
    sailing = merchantman(detail, 26.0, under_sail=True, name="hb_merchant_sail")
    _place("hb_sailing", sailing, coll, (-60.0, at.quay - 1330.0), math.radians(70.0), sea)
    # another, nearer, running before the north-westerly for the mouth: in S1 it stands dark
    # against the bright water beside the glitter path
    _place("hb_sailing_near", sailing, coll, (404.0, -1940.0), math.radians(128.0), sea)
    # the harbour at work in the middle distance of S1: a merchantman under sail entering the
    # mouth, a galley going out, ships riding at anchor inside it, a fishing boat coming home
    work = ((sailing, (288.0, -1596.0), 107.5), (kinds[2], (68.0, -1498.0), 250.0),
            (kinds[0], (159.0, -1339.0), -100.0), (kinds[1], (-20.0, -1290.0), -96.0),
            (sailing, (-237.0, -1162.0), 115.0), (skiff, (380.0, -1760.0), 100.0),
            (kinds[3], (230.0, -1690.0), 160.0), (kinds[0], (-140.0, -1060.0), -104.0))
    for i, (meshes, (px, py), hd) in enumerate(work):
        _place(f"hb_work_{i}", meshes, coll, (px, py), math.radians(hd), sea)
    count += len(work)
    print(f"[harbour] ships: {count + 2}")


def foreground(ctx, coll):
    """The visitor's ship: its bow, seen from the starboard side of the foredeck.

    Built in the camera's frame so the bow stays in the lower left whatever camera the lead
    sets. The visitor stands half a metre inboard of the starboard rail and looks a little
    to starboard of the heading, towards the Pharos: the stem post with a coil of rope hung
    on it, both bow rails closing to it over the foredeck, and the forestay rising from the
    stem head to the masthead behind. Optional shot keys: deck.turn (degrees the view is
    turned to starboard of the heading, default 8), deck.side (m from the centre line to
    the eye, default 3.0), deck.stem (m from the eye forward to the stem, default 7.5),
    deck.show.
    """
    cam = ctx.shot.camera
    cx, cy, cz = (float(v) for v in cam.pos)
    lx, ly, _ = (float(v) for v in cam.look_at)
    yaw = math.atan2(lx - cx, ly - cy)                  # view direction, from +Y towards +X
    opts = ctx.shot.get("deck", {})
    turn = math.radians(float(opts.get("turn", 8.0)))
    side = float(opts.get("side", 3.0))
    length = float(opts.get("stem", 7.5))
    eye = D.visitor.eye_height
    detail = int(ctx.detail)
    heading = yaw - turn
    breadth, sheer, bulwark, freeboard = 3.5, 0.55, 0.95, 1.9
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
    for a, b in zip(xs[:-1], xs[1:]):
        ha, hb, za, zb = half(a), half(b), deck_z(a), deck_z(b)
        hull.quad((a, -ha, za), (b, -hb, zb), (b, hb, zb), (a, ha, za))
        for sgn in (-1.0, 1.0):
            ia, ib = sgn * ha, sgn * hb
            oa, ob = sgn * (ha + 0.09), sgn * (hb + 0.09)
            ta, tb = za + bulwark, zb + bulwark
            hull.quad((a, ia, za), (b, ib, zb), (b, ib, tb), (a, ia, ta))          # inner face
            hull.quad((a, oa, ta), (b, ob, tb), (b, ob * 0.86, -freeboard - 0.4),  # planking to the water
                      (a, oa * 0.86, -freeboard - 0.4))
            ya0, ya1, yb0, yb1 = sgn * (ha - 0.07), sgn * (ha + 0.14), sgn * (hb - 0.07), sgn * (hb + 0.14)
            timber.quad((a, ya0, ta + 0.08), (b, yb0, tb + 0.08), (b, yb1, tb + 0.08), (a, ya1, ta + 0.08))
            timber.quad((a, ya0, ta - 0.05), (b, yb0, tb - 0.05), (b, yb0, tb + 0.08), (a, ya0, ta + 0.08))
            timber.quad((a, ya1, ta + 0.08), (b, yb1, tb + 0.08), (b, yb1, tb - 0.05), (a, ya1, ta - 0.05))
    # deck seams, payed with pitch, running fore and aft and cut off by the curving sides
    if detail:
        y = -breadth + 0.11
        while y < breadth - 0.05:
            for a, b in zip(xs[:-1], xs[1:]):
                if abs(y) + 0.06 < min(half(a), half(b)):
                    za, zb = deck_z(a) + 0.003, deck_z(b) + 0.003
                    timber.quad((a, y - 0.007, za), (b, y - 0.007, zb), (b, y + 0.007, zb), (a, y + 0.007, za))
            y += 0.22
    # timberheads inside both bulwarks
    x = aft + 0.5
    while x < length - 1.2:
        h, z = half(x), deck_z(x)
        timber.box(x - 0.06, x + 0.06, h - 0.14, h - 0.01, z, z + bulwark - 0.05)
        timber.box(x - 0.06, x + 0.06, -h + 0.01, -h + 0.14, z, z + bulwark - 0.05)
        x += 0.85
    # the stem post, raking forward and rising above the rails
    head = deck_z(length) + bulwark + 0.9
    _tube(timber, [(length - 0.5, 0.0, -freeboard - 0.6), (length - 0.1, 0.0, -freeboard + 0.4),
                   (length + 0.12, 0.0, 0.3), (length + 0.16, 0.0, head - 0.9), (length + 0.08, 0.0, head - 0.25),
                   (length - 0.08, 0.0, head)], 0.15, 6 if detail else 4)
    # the forestay from the stem head aft and up to the masthead
    _tube(rope, [(length + 0.05, 0.0, head - 0.15), (-2.5, 0.0, 14.5)], 0.024, 6 if detail else 4)
    # a coil hung on a peg on the stem's after face: long narrow loops, athwartships
    peg = Vector((length - 0.2, 0.0, deck_z(length) + bulwark + 0.25))
    timber.box(peg.x - 0.05, peg.x + 0.12, -0.03, 0.03, peg.z - 0.03, peg.z + 0.03)
    rng = random.Random(ctx.seed * 7 + 1)
    m = 24 if detail else 12
    for k in range(5):
        drop = rng.uniform(0.5, 0.66)
        width = rng.uniform(0.08, 0.1)
        splay = (k - 2) * 0.035 + rng.uniform(-0.01, 0.01)
        pts = []
        for j in range(m + 1):
            a = 2 * math.pi * j / m
            dz = (1 - math.cos(a)) / 2 * drop
            pts.append((peg.x - 0.05 - 0.022 * k - (1 - math.cos(a)) * 0.012,
                        math.sin(a) * width + splay * dz / drop, peg.z - dz))
        _tube(rope, pts, 0.018, 6 if detail else 4)

    ch, sh = math.cos(heading), math.sin(heading)
    port = Vector((-ch, sh, 0.0))
    origin = Vector((cx, cy, cz - eye)) + port * side
    rot = math.atan2(ch, sh)
    for name, mesher, mat, smooth in (("fg_hull", hull, "wood_oak", None), ("fg_timber", timber, "wood_dark", None),
                                      ("fg_rope", rope, "rope", 60.0)):
        lib.add(name, mesher.mesh(name, materials.get(mat), smooth=smooth), coll, loc=origin, rot=(0.0, 0.0, rot))
