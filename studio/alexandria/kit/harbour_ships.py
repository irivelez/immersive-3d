"""Ships of the Great Harbour, and the deck of the visitor's own ship.

Owner: the harbour session.

Evidence and analogy: Hellenistic merchantmen were broad, round-sterned hulls of 20 to
30 m with one mast, a square sail on a yard, a goose-neck sternpost and two steering
oars (the Kyrenia wreck, 4th century BCE; ship graffiti from Delos and Alexandria).
War galleys were long and low with a bronze ram, an outrigger for the oars and a curved
sternpost (the Athlit ram; Olympias as a modern trireme reconstruction). Invention:
every size and line here, the moorings and the ship under sail.

Moored ships are instances of a few hull meshes. The visitor's ship is built around the
shot's camera: a piece of the bow bulwark with its rail, the forestay and a coil of rope.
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


def boat(detail, length=7.0, name="hb_boat"):
    hull = _hull(f"{name}_hull", length, 2.2, 1.1, 0.4, 0.3, 0.4, 0.6, materials.get("wood_oak"), detail)
    return (hull,)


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
    # a merchantman under sail, entering the harbour mouth ahead of us
    sailing = merchantman(detail, 26.0, under_sail=True, name="hb_merchant_sail")
    _place("hb_sailing", sailing, coll, (-60.0, at.quay - 1330.0), math.radians(70.0), sea)
    print(f"[harbour] ships: {count + 1}")


def foreground(ctx, coll):
    """The visitor's ship: the bow, its stem post and rails, the forestay and a coil of rope.

    Built in the camera's frame so it stays at the frame edge whatever camera the lead sets.
    The visitor stands right forward, just aft of the stem and a little to port of the
    centreline, looking out over the port bow; the stem rises at the right edge of the frame.
    Shot keys (all optional): deck.to_stem (m aft of the stem), deck.side (m to port of the
    centreline), deck.turn (degrees the view is turned to port of the heading), deck.show.
    """
    cam = ctx.shot.camera
    cx, cy, cz = (float(v) for v in cam.pos)
    lx, ly, _ = (float(v) for v in cam.look_at)
    yaw = math.atan2(lx - cx, ly - cy)                  # view direction, from +Y towards +X
    opts = ctx.shot.get("deck", {})
    to_stem = float(opts.get("to_stem", 1.7))
    side = float(opts.get("side", 0.3))
    turn = math.radians(float(opts.get("turn", 25.0)))
    deck_z = cz - D.visitor.eye_height
    heading = yaw + turn                                # the bow points to starboard of the view
    detail = int(ctx.detail)

    def breadth(t):
        """Half-breadth at the rail, t metres aft of the stem: a fine entrance."""
        return 3.8 * min(1.0, max(t, 0.0) / 11.0) ** 0.75

    def sheer(t):
        return 0.5 * max(0.0, 1.0 - t / 8.0) ** 2

    bulwark = 0.95
    stations = [0.0] + [0.05 * 1.25 ** k for k in range(20) if 0.05 * 1.25 ** k < 14.0] + [14.0]
    hull = Mesher()
    rail = Mesher()
    for sgn in (-1, 1):                                 # -1 starboard, +1 port (ship frame: +y to port)
        for a, b in zip(stations, stations[1:]):
            ya, yb = sgn * breadth(a), sgn * breadth(b)
            za, zb = sheer(a) + bulwark, sheer(b) + bulwark
            # outer planking from the rail down below the waterline, and the inner face
            hull.quad((-a, ya, za), (-a, ya * 0.9, -2.3), (-b, yb * 0.9, -2.3), (-b, yb, zb))
            ia, ib = ya - sgn * 0.08, yb - sgn * 0.08
            hull.quad((-a, ia, za - 0.04), (-b, ib, zb - 0.04), (-b, ib, 0.0), (-a, ia, 0.0))
            # the cap rail: a moulded timber a little wider than the bulwark
            w0, w1 = 0.05, -0.13
            rail.quad((-a, ya + sgn * w0, za + 0.07), (-b, yb + sgn * w0, zb + 0.07),
                      (-b, yb + sgn * w1, zb + 0.07), (-a, ya + sgn * w1, za + 0.07))
            rail.quad((-a, ya + sgn * w0, za - 0.03), (-b, yb + sgn * w0, zb - 0.03),
                      (-b, yb + sgn * w0, zb + 0.07), (-a, ya + sgn * w0, za + 0.07))
            rail.quad((-b, yb + sgn * w1, zb - 0.03), (-a, ya + sgn * w1, za - 0.03),
                      (-a, ya + sgn * w1, za + 0.07), (-b, yb + sgn * w1, zb + 0.07))
        t = 0.9
        while t < 14.0:                                  # timberheads along the inside
            y = sgn * (breadth(t) - 0.12)
            rail.oriented_box((-t, y, (sheer(t) + bulwark) * 0.5), (0.05, 0.05, (sheer(t) + bulwark) * 0.5 + 0.03), 0.0)
            t += 0.8
    # deck planks
    board = 0.2
    y = -3.8
    while y < 3.8:
        for a, b in zip(stations, stations[1:]):
            if abs(y) + board > min(breadth(a), breadth(b)) - 0.1:
                continue
            hull.quad((-a, y + 0.006, 0.0), (-a, y + board - 0.006, 0.0), (-b, y + board - 0.006, 0.0), (-b, y + 0.006, 0.0))
        y += board
    # the stem post, rising above the rail and curling aft at its head
    stem_top = sheer(0.0) + bulwark
    stem = [(0.25, 0.0, -2.3), (0.3, 0.0, 0.0), (0.2, 0.0, stem_top), (0.12, 0.0, stem_top + 0.55),
            (-0.02, 0.0, stem_top + 0.85), (-0.2, 0.0, stem_top + 0.95), (-0.32, 0.0, stem_top + 0.82),
            (-0.28, 0.0, stem_top + 0.68)]
    _tube(rail, stem, 0.12, 10 if detail else 6)
    # forestay from the stem head to the masthead, far aft and high
    stay = Mesher()
    _tube(stay, [(0.05, 0.0, stem_top + 0.6), (-11.0, 0.0, 15.0)], 0.02, 8)
    # a coil of rope hung on the stem post, its loops falling on the port side
    coil = Mesher()
    peg = Vector((-0.05, 0.14, stem_top + 0.35))
    loops = 6
    for k in range(loops):
        height = 0.62 - 0.03 * k
        width = 0.2 + 0.015 * k
        twist = 0.18 * (k - loops / 2) / loops
        pts = []
        n = 28 if detail else 14
        for i in range(n + 1):
            a = 2 * math.pi * i / n
            x = peg.x - math.sin(a) * width * 0.35 + twist
            y = peg.y + 0.04 + 0.02 * k + (1 - math.cos(a)) * 0.04
            z = peg.z - (1 - math.cos(a)) * height / 2
            pts.append((x + math.sin(a) * width, y, z))
        _tube(coil, pts, 0.016, 6 if detail else 4)
    # place: the ship frame's origin at the stem foot on deck level, x forward, y to port
    ch, sh = math.cos(heading), math.sin(heading)
    fwd = Vector((sh, ch, 0.0))
    port = Vector((-ch, sh, 0.0))
    origin = Vector((cx, cy, deck_z)) + fwd * to_stem - port * side
    rot = math.atan2(fwd.y, fwd.x)
    for name, mesher, mat, smooth in (("fg_hull", hull, "wood_oak", None), ("fg_rail", rail, "wood_dark", 40.0),
                                      ("fg_stay", stay, "rope", 60.0), ("fg_coil", coil, "rope", 60.0)):
        lib.add(name, mesher.mesh(name, materials.get(mat), smooth=smooth), coll, loc=origin, rot=(0.0, 0.0, rot))
