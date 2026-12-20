"""Ships of the Great Harbour, and the deck of the visitor's own ship.

Owner: the harbour session.

Evidence and analogy: Hellenistic merchantmen were broad, round-sterned hulls of 20 to
30 m with one mast, a square sail on a yard, a goose-neck sternpost and two steering
oars (the Kyrenia wreck, 4th century BCE; ship graffiti from Delos and Alexandria).
War galleys were long and low with a bronze ram, an outrigger for the oars and a curved
sternpost (the Athlit ram; Olympias as a modern trireme reconstruction). Invention:
every size and line here, the moorings and the ship under sail.

Moored ships are instances of a few hull meshes. The visitor's ship is built around the
shot's camera: a length of the port bulwark forward of the mast with its rail, two shrouds
on their deadeyes and a coil of rope, kept in the frame's bottom-right corner.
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
    print(f"[harbour] ships: {count + 2}")


def _disc(m, centre, radius, thickness, sides):
    """A deadeye: a short closed cylinder with its axis athwartships (along y)."""
    cx, cy, cz = centre
    a = [(cx + radius * math.cos(2 * math.pi * i / sides), cy - thickness / 2, cz + radius * math.sin(2 * math.pi * i / sides)) for i in range(sides)]
    b = [(x, cy + thickness / 2, z) for x, _, z in a]
    for i in range(sides):
        j = (i + 1) % sides
        m.quad(a[i], a[j], b[j], b[i])
    m.poly(list(reversed(a)))
    m.poly(b)


def _extrude(m, profile, x0, x1):
    """Sweep a closed (y, z) profile along x from x0 to x1, with end caps."""
    n = len(profile)
    for k in range(n):
        (ya, za), (yb, zb) = profile[k], profile[(k + 1) % n]
        m.quad((x0, ya, za), (x0, yb, zb), (x1, yb, zb), (x1, ya, za))
    m.poly([(x0, y, z) for y, z in reversed(profile)])
    m.poly([(x1, y, z) for y, z in profile])


def foreground(ctx, coll):
    """The visitor's ship: a length of the port bulwark with its rail, timberheads, a pin
    rail with a coil of rope, and the port shrouds with their deadeyes.

    Built in the camera's frame so it stays in the bottom-right corner whatever camera the
    lead sets: the visitor stands just inboard of the port rail, forward of the mast, and
    looks out over the port bow, the bow itself out of frame to the right. Optional shot
    keys: deck.turn (degrees the view is turned to port of the heading, default 48),
    deck.across (m from the eye to the rail, default 0.85), deck.drop (m from the eye down
    to the rail, default 0.6), deck.show.
    """
    cam = ctx.shot.camera
    cx, cy, cz = (float(v) for v in cam.pos)
    lx, ly, _ = (float(v) for v in cam.look_at)
    yaw = math.atan2(lx - cx, ly - cy)                  # view direction, from +Y towards +X
    opts = ctx.shot.get("deck", {})
    turn = math.radians(float(opts.get("turn", 48.0)))
    across = float(opts.get("across", 0.85))
    eye = D.visitor.eye_height
    rail_top = eye - float(opts.get("drop", 0.6))       # above the deck
    detail = int(ctx.detail)
    heading = yaw + turn
    x0, x1 = -5.0, 10.0
    beam = 7.6
    yi, yo = across - 0.07, across + 0.07               # inner and outer faces of the bulwark

    hull = Mesher()
    # outer planking down below the waterline, inner face down to the deck, in planks
    planks = 4
    for k in range(planks):
        z0 = rail_top * k / planks
        z1 = rail_top * (k + 1) / planks - 0.006
        hull.quad((x0, yi, z0), (x0, yi, z1), (x1, yi, z1), (x1, yi, z0))
    hull.quad((x1, yo, rail_top), (x1, yo + 0.12, -2.3), (x0, yo + 0.12, -2.3), (x0, yo, rail_top))
    # wale: a heavy strake along the outside just below the rail
    _extrude(hull, [(yo, rail_top - 0.55), (yo + 0.1, rail_top - 0.53), (yo + 0.1, rail_top - 0.33), (yo, rail_top - 0.3)], x0, x1)
    # deck planks running fore and aft
    y = yi
    while y > across - beam:
        hull.quad((x0, y - 0.19, 0.0), (x1, y - 0.19, 0.0), (x1, y - 0.006, 0.0), (x0, y - 0.006, 0.0))
        y -= 0.2

    timber = Mesher()
    # cap rail, a little wider than the bulwark, with eased edges
    _extrude(timber, [(yi - 0.05, rail_top - 0.03), (yo + 0.04, rail_top - 0.03), (yo + 0.05, rail_top + 0.04),
                      (yo + 0.03, rail_top + 0.07), (yi - 0.03, rail_top + 0.07), (yi - 0.05, rail_top + 0.04)], x0, x1)
    # timberheads inside the bulwark
    t = x0 + 0.35
    while t < x1:
        timber.box(t - 0.06, t + 0.06, yi - 0.13, yi, 0.0, rail_top - 0.03)
        t += 0.72
    # pin rail with belaying pins
    timber.box(1.0, 2.9, yi - 0.2, yi, 0.66, 0.78)
    pins = (1.35, 1.95, 2.55)
    for px in pins:
        _tube(timber, [(px, yi - 0.1, 0.5), (px, yi - 0.1, 1.0)], 0.022, 6)
    # chain-plates and deadeyes outside the rail, shrouds up to the masthead
    rope = Mesher()
    mast = (0.2, across - beam / 2, 14.0)
    for fx in (2.9, 3.7):
        timber.box(fx - 0.05, fx + 0.05, yo + 0.02, yo + 0.08, rail_top - 0.9, rail_top + 0.18)
        lower = (fx, yo + 0.11, rail_top + 0.25)
        upper = (fx - 0.04, yo + 0.10, rail_top + 0.78)
        for c in (lower, upper):
            _disc(timber, c, 0.085, 0.055, 12 if detail else 8)
        for dy in (-0.04, 0.04):                         # lanyards between the deadeyes
            _tube(rope, [(lower[0] + dy, lower[1], lower[2] + 0.05), (upper[0] + dy, upper[1], upper[2] - 0.05)], 0.009, 4)
        _tube(rope, [(upper[0], upper[1], upper[2] + 0.05), mast], 0.022, 8)
    # a coil of rope hung on the forward shroud just above its deadeye: long narrow loops
    # of uneven length that splay a little, and the tail hanging below them
    top = Vector(mast)
    foot = Vector((3.66, yo + 0.10, rail_top + 0.83))
    hang = foot + (top - foot) * (0.22 / (top - foot).length)
    rng = random.Random(ctx.seed * 7 + 1)
    loops = 5
    n = 24 if detail else 12
    for k in range(loops):
        length = rng.uniform(0.55, 0.72)
        width = rng.uniform(0.075, 0.1)
        splay = (k - (loops - 1) / 2) * 0.035 + rng.uniform(-0.01, 0.01)
        pts = []
        for i in range(n + 1):
            a = 2 * math.pi * i / n
            dz = (1 - math.cos(a)) / 2 * length
            pts.append((hang.x + math.sin(a) * width + splay * dz / length,
                        hang.y + 0.025 + 0.022 * k + (1 - math.cos(a)) * 0.015,
                        hang.z - dz))
        _tube(rope, pts, 0.018, 6 if detail else 4)
    _tube(rope, [(hang.x + 0.06, hang.y + 0.05, hang.z - 0.05), (hang.x + 0.1, hang.y + 0.08, hang.z - 0.5),
                 (hang.x + 0.08, hang.y + 0.1, hang.z - 0.95)], 0.018, 6 if detail else 4)

    ch, sh = math.cos(heading), math.sin(heading)
    fwd = Vector((sh, ch, 0.0))
    origin = Vector((cx, cy, cz - eye))
    rot = math.atan2(fwd.y, fwd.x)
    for name, mesher, mat, smooth in (("fg_hull", hull, "wood_oak", None), ("fg_timber", timber, "wood_dark", None),
                                      ("fg_rope", rope, "rope", 60.0)):
        lib.add(name, mesher.mesh(name, materials.get(mat), smooth=smooth), coll, loc=origin, rot=(0.0, 0.0, rot))
