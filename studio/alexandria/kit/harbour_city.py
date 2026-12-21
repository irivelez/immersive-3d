"""The shore of the Great Harbour seen from the water: quay, landing stair, warehouses,
stoas, the royal quarter on its cape, the city behind, the breakwaters and Pharos island.

Owner: the harbour session.

Evidence: the harbour faces north; the royal quarter with its palaces and gardens lies on
the shore and on Cape Lochias to the east (left from an arriving ship); the Heptastadion
causeway joins the city to Pharos island in the west; the streets run on a grid; houses
are flat-roofed, public buildings have tiled roofs (Strabo 17.1.6-10; Diodorus 17.52).
Analogy: warehouses and stoas after Hellenistic harbour towns (Delos, Rhodes); house
blocks after Delos and the Fayum towns. Invention: every position and size here.

Everything sits in the hall frame: the quay edge at y = stations().quay, the city ground
at stations().ground (z = -2.4), the quay top at D.site.quay_level (z = -3.5).
"""
import math
import random

import bmesh
from mathutils import Matrix, Vector

from .. import lib, materials
from ..config import D
from . import harbour_weather
from .harbour_masonry import Mesher, faces_of

# land outlines in the hall frame (x, y); invention guided by the harbour's topography
CAPE = [(-1180.0, -150.0), (-1215.0, -420.0), (-1190.0, -720.0), (-1120.0, -930.0), (-1010.0, -1040.0),
        (-905.0, -1015.0), (-840.0, -900.0), (-805.0, -700.0), (-790.0, -480.0), (-775.0, -300.0),
        (-760.0, -239.0)]
BREAKWATER = [(-960.0, -1010.0), (-760.0, -1180.0), (-520.0, -1330.0), (-330.0, -1420.0)]
ISLAND = [(420.0, -1585.0), (650.0, -1540.0), (1000.0, -1560.0), (1500.0, -1600.0), (2100.0, -1640.0),
          (2900.0, -1700.0), (3600.0, -1760.0), (3650.0, -1980.0), (2900.0, -1950.0), (2100.0, -1900.0),
          (1500.0, -1860.0), (1000.0, -1800.0), (700.0, -1760.0), (450.0, -1720.0)]
HEPTASTADION = [(1440.0, -239.0), (1225.0, -1560.0)]


# Pharos island's quay under the tower, where a merchantman lies moored in S1: its centre
# line in the hall frame, its width, and its top above the sea
ISLAND_QUAY = ((470.9, -1729.3), (639.1, -1756.3), 12.0, 1.6)


def quay_spots(n=10, seed=0):
    """Places for people working on the island quay, (x, y, z, heading), for the figures team:
    S1 sees the quay at 400 to 530 m, where a figure is about 10 px tall at 1080 lines.
    Spots keep 2 to 5 m in from the seaward edge, along the ships moored there."""
    (x0, y0), (x1, y1), width, top = ISLAND_QUAY
    rng = random.Random(seed * 17 + 3)
    length = math.hypot(x1 - x0, y1 - y0)
    tx, ty = (x1 - x0) / length, (y1 - y0) / length
    sx, sy = ty, -tx                                   # towards the sea (-Y side)
    spots = []
    for i in range(n):
        t = (i + 0.5) / n * 0.8 + 0.1 + rng.uniform(-0.03, 0.03)
        off = width / 2 - rng.uniform(2.0, 5.0)
        spots.append((x0 + (x1 - x0) * t + sx * off, y0 + (y1 - y0) * t + sy * off, D.site.sea_level + top,
                      rng.uniform(-math.pi, math.pi)))
    return spots


class Kit:
    """Shared building meshes, made once and placed many times."""

    def __init__(self, detail, seed):
        self.detail = detail
        self.rng = random.Random(seed)
        self.cache = {}

    def get(self, key, make):
        if key not in self.cache:
            self.cache[key] = make()
        return self.cache[key]


def _gable(m, x0, x1, y0, y1, z, rise, overhang=0.5):
    """A pitched roof with its ridge along x, and the two gable ends."""
    x0, x1 = x0 - overhang, x1 + overhang
    ym = (y0 + y1) / 2
    y0, y1 = y0 - overhang, y1 + overhang
    zt = z + rise
    m.quad((x0, y0, z - 0.1), (x1, y0, z - 0.1), (x1, ym, zt), (x0, ym, zt))
    m.quad((x1, y1, z - 0.1), (x0, y1, z - 0.1), (x0, ym, zt), (x1, ym, zt))
    m.poly(((x0, y1, z - 0.1), (x0, y0, z - 0.1), (x0, ym, zt)))
    m.poly(((x1, y0, z - 0.1), (x1, y1, z - 0.1), (x1, ym, zt)))
    # undersides so a low sun does not see through the eaves
    m.quad((x0, ym, zt - 0.25), (x1, ym, zt - 0.25), (x1, y0, z - 0.35), (x0, y0, z - 0.35))
    m.quad((x1, ym, zt - 0.25), (x0, ym, zt - 0.25), (x0, y1, z - 0.35), (x1, y1, z - 0.35))


def _walls(m, w, d, h, rows, rng, window=(0.8, 1.1), door_side=None, detail=1, depth=0.35):
    """Four walls of a block centred on the origin, with windows on `rows` storeys."""
    for f, (n, t) in enumerate(faces_of(4, 0.0)):
        half = (d if f % 2 == 0 else w) / 2.0          # faces 0 and 2 face +-X: their length is d
        reach = (w if f % 2 == 0 else d) / 2.0
        openings = []
        if detail:
            storey = h / max(rows, 1)
            count = max(1, int(2 * half / 4.2))
            for r in range(rows):
                v0 = r * storey + storey * 0.45
                for c in range(count):
                    if rng.random() < 0.35:
                        continue
                    u = -half + (c + 0.5) * (2 * half / count)
                    openings.append((u - window[0] / 2, u + window[0] / 2, v0, min(v0 + window[1], h - 0.3)))
            if door_side == f:
                openings = [o for o in openings if o[2] > 3.0]
                openings.append((-1.3, 1.3, 0.0, 3.0))
        m.panel(n * reach, t, n, -half, half, 0.0, h, openings, depth=depth)


def house(kit, w, d, h, rows, variant):
    def make():
        rng = random.Random(variant * 7919 + int(w * 10) + int(h))
        walls = Mesher()
        _walls(walls, w, d, h, rows, rng, detail=kit.detail, door_side=rng.choice((1, 3)))
        walls.box(-w / 2, w / 2, -d / 2, d / 2, h - 0.05, h)                 # roof slab
        par = 0.7
        for (x0, x1, y0, y1) in ((-w / 2, w / 2, -d / 2, -d / 2 + 0.35), (-w / 2, w / 2, d / 2 - 0.35, d / 2),
                                 (-w / 2, -w / 2 + 0.35, -d / 2, d / 2), (w / 2 - 0.35, w / 2, -d / 2, d / 2)):
            walls.box(x0, x1, y0, y1, h, h + par)
        roof = Mesher()
        if variant % 3 == 0:
            # a roof room with a lean-to of tiles
            px, py = w * 0.3, d * 0.3
            walls.box(-px, px * 0.4, -py, py, h, h + 2.6)
            _gable(roof, -px, px * 0.4, -py, py, h + 2.6, 0.9, overhang=0.3)
        elif variant % 3 == 1:
            # a tiled pent roof over part of the terrace
            _gable(roof, -w / 2 + 0.4, w / 2 - 0.4, -d / 2 + 0.4, -d / 2 + d * 0.45, h + 0.1, 1.0, overhang=0.2)
        material = materials.get("stucco_white" if variant % 4 else "limestone_ashlar")
        mesh = walls.mesh(f"hb_house_{w:.0f}_{d:.0f}_{h:.0f}_{variant}", material)
        if len(roof.bm.faces):
            tiles = roof.mesh(f"hb_house_roof_{w:.0f}_{d:.0f}_{h:.0f}_{variant}", materials.get("terracotta"))
        else:
            roof.bm.free()
            tiles = None
        return mesh, tiles
    return kit.get(("house", w, d, h, rows, variant), make)


def crown(kit, w, d, h, variant):
    """What rises above a palace block's main cornice, so that the royal quarter reads from
    the sea as stepped masses under tiled roofs rather than as boxes (invention, after the
    stepped, roofed palace blocks of Hellenistic Pella and Vergina): a set-back upper
    storey under its own roof beside a hall roof, a pedimented roof over the whole block,
    or a corner belvedere over a roof terrace. Returns (walls, roof) meshes centred like
    the block, standing on z = 0 at its roof; walls may be None."""
    def make():
        rng = random.Random(variant * 131 + int(w) * 7 + int(d))
        walls, roof = Mesher(), Mesher()
        kind = variant % 3
        if kind == 0:
            uw, ud, uh = w * 0.42, d * 0.6, 5.5
            ux = -w / 2 + uw / 2 + 2.0
            _walls(walls, uw, ud, uh, 1, rng, detail=kit.detail)
            walls.box(-uw / 2, uw / 2, -ud / 2, ud / 2, uh - 0.05, uh)
            bmesh.ops.translate(walls.bm, verts=walls.bm.verts[:], vec=(ux, 0.0, 0.0))
            _gable(roof, ux - uw / 2, ux + uw / 2, -ud / 2, ud / 2, uh, ud * 0.16, overhang=0.6)
            _gable(roof, ux + uw / 2 + 1.5, w / 2 - 1.0, -d / 2 + 2.0, d / 2 - 2.0, 0.4, (d - 4.0) * 0.14,
                   overhang=0.4)
        elif kind == 1:
            _gable(roof, -w / 2 + 0.6, w / 2 - 0.6, -d / 2 + 0.6, d / 2 - 0.6, 0.4, d * 0.15, overhang=0.8)
        else:
            bw = min(9.0, w * 0.25)
            bx, by = w / 2 - bw / 2 - 1.0, -d / 2 + bw / 2 + 1.0
            _walls(walls, bw, bw, 8.0, 2, rng, detail=kit.detail)
            walls.box(-bw / 2, bw / 2, -bw / 2, bw / 2, 7.95, 8.0)
            bmesh.ops.translate(walls.bm, verts=walls.bm.verts[:], vec=(bx, by, 0.0))
            _gable(roof, bx - bw / 2, bx + bw / 2, by - bw / 2, by + bw / 2, 8.0, bw * 0.3, overhang=0.6)
        if len(walls.bm.faces):
            walls_mesh = walls.mesh(f"hb_crown_walls_{w:.0f}_{d:.0f}_{variant}", materials.get("stucco_white"))
        else:
            walls.bm.free()
            walls_mesh = None
        return walls_mesh, roof.mesh(f"hb_crown_roof_{w:.0f}_{d:.0f}_{variant}", materials.get("terracotta"))
    return kit.get(("crown", w, d, h, variant), make)


def warehouse(kit, length, depth, h):
    def make():
        rng = random.Random(int(length * 13 + depth))
        walls = Mesher()
        # doors along both long sides, small high windows
        for sgn in (-1, 1):
            n = Vector((0.0, sgn, 0.0))
            t = Vector((0.0, 0.0, 1.0)).cross(n)
            openings = []
            if kit.detail:
                bays = max(2, int(length / 6.0))
                for b in range(bays):
                    u = -length / 2 + (b + 0.5) * length / bays
                    if b % 2 == 0:
                        openings.append((u - 1.4, u + 1.4, 0.0, 3.6))
                    else:
                        openings.append((u - 0.4, u + 0.4, h - 2.4, h - 1.2))
            walls.panel(n * (depth / 2), t, n, -length / 2, length / 2, 0.0, h, openings, depth=0.5)
        for sgn in (-1, 1):
            n = Vector((sgn, 0.0, 0.0))
            t = Vector((0.0, 0.0, 1.0)).cross(n)
            walls.panel(n * (length / 2), t, n, -depth / 2, depth / 2, 0.0, h, (), depth=0.5)
            # gable wall up to the ridge
            rise = depth / 2 * math.tan(math.radians(16))
            x = sgn * length / 2
            walls.poly(((x, -sgn * depth / 2, h), (x, sgn * depth / 2, h), (x, 0.0, h + rise))
                       if sgn > 0 else ((x, depth / 2, h), (x, -depth / 2, h), (x, 0.0, h + rise)))
        roof = Mesher()
        _gable(roof, -length / 2, length / 2, -depth / 2, depth / 2, h, depth / 2 * math.tan(math.radians(16)), 0.7)
        return (walls.mesh(f"hb_warehouse_{length:.0f}_{depth:.0f}", materials.get("limestone_ashlar")),
                roof.mesh(f"hb_warehouse_roof_{length:.0f}_{depth:.0f}", materials.get("terracotta")))
    return kit.get(("warehouse", length, depth, h), make)


def stoa(kit, length, depth, h, spacing=3.2):
    """A colonnade with a back wall and a lean-to tiled roof, front towards -Y."""
    def make():
        stone = Mesher()
        stone.box(-length / 2, length / 2, depth / 2 - 0.6, depth / 2, 0.0, h + 1.2)    # back wall
        stone.box(-length / 2 - 0.4, length / 2 + 0.4, -depth / 2 - 0.8, depth / 2 + 0.2, -0.6, 0.0)  # stylobate
        count = max(2, int(length / spacing))
        col_r = h / 14.0
        sides = 8 if kit.detail else 6
        for c in range(count + 1):
            x = -length / 2 + c * length / count
            stone.prism(sides, col_r * 1.1, col_r * 0.9, 0.0, h - 0.35, cx=x, cy=-depth / 2, flat=False)
            stone.box(x - col_r * 1.4, x + col_r * 1.4, -depth / 2 - col_r * 1.4, -depth / 2 + col_r * 1.4, h - 0.35, h)
        stone.box(-length / 2, length / 2, -depth / 2 - 0.45, -depth / 2 + 0.45, h, h + 0.9)            # architrave
        roof = Mesher()
        z0, z1 = h + 0.9, h + 0.9 + depth * 0.28
        y0, y1 = -depth / 2 - 0.8, depth / 2
        roof.quad((-length / 2 - 0.3, y0, z0), (length / 2 + 0.3, y0, z0), (length / 2 + 0.3, y1, z1), (-length / 2 - 0.3, y1, z1))
        roof.quad((length / 2 + 0.3, y0, z0 - 0.3), (-length / 2 - 0.3, y0, z0 - 0.3), (-length / 2 - 0.3, y1, z1 - 0.3), (length / 2 + 0.3, y1, z1 - 0.3))
        for sgn in (-1, 1):
            x = sgn * (length / 2 + 0.3)
            roof.poly(((x, y0, z0 - 0.3), (x, y1, z1 - 0.3), (x, y1, z1), (x, y0, z0)) if sgn > 0 else
                      ((x, y0, z0), (x, y1, z1), (x, y1, z1 - 0.3), (x, y0, z0 - 0.3)))
        return (stone.mesh(f"hb_stoa_{length:.0f}_{depth:.0f}_{h:.0f}", materials.get("marble_white")),
                roof.mesh(f"hb_stoa_roof_{length:.0f}_{depth:.0f}_{h:.0f}", materials.get("terracotta")))
    return kit.get(("stoa", length, depth, h), make)


def temple(kit, cols_front, cols_side, col_h, spacing):
    """A peripteral temple on a stepped podium, front towards -Y, centred on the origin."""
    def make():
        w = (cols_front - 1) * spacing
        d = (cols_side - 1) * spacing
        stone = Mesher()
        steps = 3
        for s in range(steps):
            e = (steps - s) * 0.6
            stone.box(-w / 2 - e - 1.2, w / 2 + e + 1.2, -d / 2 - e - 1.2, d / 2 + e + 1.2, s * 0.5 - 0.5, (s + 1) * 0.5 - 0.5)
        base = steps * 0.5 - 0.5
        r = col_h / 18.0
        sides = 10 if kit.detail else 6
        for i in range(cols_front):
            for j in range(cols_side):
                if 0 < i < cols_front - 1 and 0 < j < cols_side - 1:
                    continue
                x, y = -w / 2 + i * spacing, -d / 2 + j * spacing
                stone.prism(sides, r * 1.12, r * 0.92, base, base + col_h, cx=x, cy=y, flat=False)
                stone.box(x - r * 1.35, x + r * 1.35, y - r * 1.35, y + r * 1.35, base + col_h - 0.3, base + col_h + 0.1)
        # cella, a little shorter than the colonnade
        stone.box(-w / 2 + spacing * 0.9, w / 2 - spacing * 0.9, -d / 2 + spacing * 1.6, d / 2 - spacing * 0.9, base, base + col_h)
        top = base + col_h + 0.1
        ent = col_h * 0.22
        stone.box(-w / 2 - r * 1.5, w / 2 + r * 1.5, -d / 2 - r * 1.5, d / 2 + r * 1.5, top, top + ent)
        rise = (w / 2 + r * 1.5) * math.tan(math.radians(14))
        # pediments at front and back
        for y in (-d / 2 - r * 1.5, d / 2 + r * 1.5):
            pts = ((-w / 2 - r * 1.5, y, top + ent), (w / 2 + r * 1.5, y, top + ent), (0.0, y, top + ent + rise))
            stone.poly(pts if y > 0 else tuple(reversed(pts)))
        roof = Mesher()
        # ridge along y: build with x as the long axis then swap
        x0, x1 = -w / 2 - r * 1.5, w / 2 + r * 1.5
        y0, y1 = -d / 2 - r * 1.5 - 0.4, d / 2 + r * 1.5 + 0.4
        zt = top + ent + rise
        roof.quad((x0 - 0.4, y1, top + ent - 0.05), (x0 - 0.4, y0, top + ent - 0.05), (0.0, y0, zt + 0.1), (0.0, y1, zt + 0.1))
        roof.quad((x1 + 0.4, y0, top + ent - 0.05), (x1 + 0.4, y1, top + ent - 0.05), (0.0, y1, zt + 0.1), (0.0, y0, zt + 0.1))
        return (stone.mesh(f"hb_temple_{cols_front}_{cols_side}_{col_h:.0f}", materials.get("marble_white")),
                roof.mesh(f"hb_temple_roof_{cols_front}_{cols_side}_{col_h:.0f}", materials.get("terracotta")))
    return kit.get(("temple", cols_front, cols_side, col_h, spacing), make)


def palm(kit, height, variant):
    def make():
        rng = random.Random(variant * 31 + 7)
        trunk = Mesher()
        lean = rng.uniform(-0.06, 0.06)
        segs = 5
        for s in range(segs):
            z0, z1 = height * s / segs, height * (s + 1) / segs
            trunk.prism(6, 0.24 - 0.02 * s, 0.22 - 0.02 * s, z0, z1, cx=lean * z0, cy=0.0, flat=False, caps=False)
        crown = Mesher()
        top = Vector((lean * height, 0.0, height))
        fronds = 14 if kit.detail else 8
        for f in range(fronds):
            a = f * 2.0 * math.pi / fronds + rng.uniform(-0.2, 0.2)
            droop = rng.uniform(0.15, 0.9)
            length = rng.uniform(2.6, 3.6)
            d = Vector((math.cos(a), math.sin(a), 0.0))
            side = Vector((-math.sin(a), math.cos(a), 0.0))
            mid = top + d * (length * 0.5) + Vector((0, 0, 0.5 - droop * 0.3))
            tip = top + d * length + Vector((0, 0, -droop))
            wdt = 0.55
            crown.quad(top - side * 0.08, top + side * 0.08, mid + side * wdt, mid - side * wdt)
            crown.quad(mid - side * wdt, mid + side * wdt, tip + side * 0.05, tip - side * 0.05)
        return (trunk.mesh(f"hb_palm_trunk_{variant}", materials.get("wood_dark")),
                crown.mesh(f"hb_palm_crown_{variant}", materials.get("foliage")))
    return kit.get(("palm", height, variant), make)


def _place(name, meshes, coll, loc, rot=0.0, scale=1.0):
    for k, mesh in enumerate(meshes):
        if mesh is not None:
            lib.add(f"{name}_{k}", mesh, coll, loc=loc, rot=(0.0, 0.0, rot), scale=(scale, scale, scale))


def _land(name, outline, z_top, z_foot, margin, coll, material, detail):
    """A low flat landmass from an outline: a top face and a sloping shore into the sea."""
    bm = bmesh.new()
    pts = [Vector((x, y, 0.0)) for x, y in outline]
    # centroid for pushing the shore outwards
    c = sum(pts, Vector()) / len(pts)
    top = [bm.verts.new((p.x, p.y, z_top)) for p in pts]
    foot = []
    for p in pts:
        d = (p - c)
        d.z = 0.0
        d.normalize()
        foot.append(bm.verts.new((p.x + d.x * margin, p.y + d.y * margin, z_foot)))
    try:
        bm.faces.new(top)
    except ValueError:
        pass
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        try:
            bm.faces.new((foot[i], foot[j], top[j], top[i]))
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = lib.finish(bm, name, materials.get(material))
    return lib.add(name, mesh, coll)


def _strip(points, width):
    """Quad strip outline around a polyline (for breakwaters and causeways)."""
    left, right = [], []
    for i, p in enumerate(points):
        a = Vector(points[max(i - 1, 0)])
        b = Vector(points[min(i + 1, len(points) - 1)])
        t = (b - a).normalized()
        n = Vector((-t.y, t.x))
        left.append((p[0] + n.x * width / 2, p[1] + n.y * width / 2))
        right.append((p[0] - n.x * width / 2, p[1] - n.y * width / 2))
    return left + list(reversed(right))


def build(ctx, coll, at, hall_built, approach_built):
    detail = int(ctx.detail)
    site = D.site
    rng = random.Random(ctx.seed * 101 + 17)
    kit = Kit(detail, ctx.seed)
    sea = site.sea_level
    quay_top = site.quay_level
    ground = at.ground
    quay_y = at.quay
    walk_far = at.walk_far

    # ground of the city, a hair below the approach's paving so the two never fight
    land = lib.Boxes()
    land.add(-760.0, 1450.0, walk_far + 1.0, 5200.0, ground - 6.0, ground - 0.02)
    land.add(-1250.0, -760.0, -240.0, 5200.0, ground - 6.0, ground - 0.02)
    land.add(-6000.0, -1250.0, -150.0, 5200.0, ground - 6.0, ground - 0.02)
    land.add(1450.0, 6000.0, -200.0, 5200.0, ground - 6.0, ground - 0.02)
    lib.add("harbour_ground", land.mesh("harbour_ground", materials.get("earth")), coll)

    # the quay: wall into the sea, deck at quay level, retaining step up to the city ground
    quay = lib.Boxes()
    quay.add(-760.0, 1440.0, quay_y, walk_far, sea - 4.0, quay_top)
    lib.add("harbour_quay", quay.mesh("harbour_quay", materials.get("limestone_ashlar")), coll)
    terrace = lib.Boxes()
    terrace.add(-760.0, 1440.0, walk_far, walk_far + 1.0, sea - 4.0, ground - 0.02)
    lib.add("harbour_terrace_wall", terrace.mesh("harbour_terrace_wall", materials.get("limestone_ashlar")), coll)
    deck = lib.Boxes()
    deck.add(-760.0, 1440.0, quay_y + 0.6, walk_far, quay_top - 0.3, quay_top + 0.02)
    lib.add("harbour_quay_deck", deck.mesh("harbour_quay_deck", materials.get("paving_limestone")), coll)

    # the landing stair from the quay up to the colonnaded walk (z = ground) at y = walk_far
    stair = lib.Boxes()
    risers = 7
    rise = (ground - quay_top) / risers
    tread = D.approach.step_tread
    half = 15.0
    for i in range(risers):
        y1 = walk_far - i * tread
        stair.add(-half, half, y1 - tread, walk_far + 0.6, quay_top, ground - i * rise)
    # flanking pedestals
    for sgn in (-1, 1):
        stair.add(sgn * half, sgn * (half + 3.2), walk_far - risers * tread - 0.4, walk_far + 0.6, quay_top, ground + 1.4)
    lib.add("harbour_landing_stair", stair.mesh("harbour_landing_stair", materials.get("marble_white")), coll)

    # mooring stones along the edge, and boat stairs down to the water
    bollard = lib.lathe("hb_bollard", [(0.32, 0.0), (0.34, 0.45), (0.26, 0.55), (0.3, 0.75), (0.0, 0.82)],
                        segments=10 if detail else 6, material=materials.get("granite_grey"))
    x = -740.0
    while x < 1420.0:
        if abs(x) > 18.0:
            lib.add(f"hb_bollard_{int(x)}", bollard, coll, loc=(x, quay_y + 1.0, quay_top))
        x += 14.0
    steps = lib.Boxes()
    for bx in (-520.0, -260.0, 160.0, 470.0, 820.0, 1180.0):
        for i in range(8):
            z_top = quay_top - i * 0.2
            steps.add(bx - 3.0, bx + 3.0, quay_y - 0.4 - (i + 1) * 0.35, quay_y + 0.2, sea - 1.2, z_top)
    lib.add("harbour_boat_stairs", steps.mesh("harbour_boat_stairs", materials.get("limestone_ashlar")), coll)

    # the cape (royal quarter), its breakwater, Pharos island and the Heptastadion
    # their shores carry the waterline: foam where the swell breaks, the wet band above
    cape = _land("harbour_cape", CAPE, ground - 0.02, sea - 6.0, 18.0, coll, "earth", detail)
    cape.data.materials[0] = harbour_weather.shore("earth", 0.6)
    breakwater = _strip_mesh("harbour_breakwater", BREAKWATER, 16.0, sea + 2.2, sea - 6.0)
    breakwater.materials[0] = harbour_weather.shore("limestone_rough")
    lib.add("harbour_breakwater", breakwater, coll)
    island = _land("harbour_island", ISLAND, sea + 2.4, sea - 6.0, 22.0, coll, "sand", detail)
    island.data.materials[0] = harbour_weather.shore("sand", 0.8)
    lib.add("harbour_heptastadion", _strip_mesh("harbour_heptastadion", HEPTASTADION, 26.0, sea + 3.2, sea - 6.0), coll)

    # waterfront: a stoa along the quay and warehouses behind it, broken by cross streets
    def clear(x, y, r=0.0):
        # keep the approach, forecourt and hall to their owners
        if abs(x) < 26.0 + r and y < 0.0:
            return False
        if abs(x) < 48.0 + r and -90.0 < y < 200.0:
            return False
        # when the approach is built, its own neighbourhood ("beyond") fills this block
        if approach_built and -205.0 - r < x < 145.0 + r and y < 175.0 + r:
            return False
        return True

    x = -740.0
    while x < 1400.0:
        length = rng.choice((48.0, 60.0, 72.0))
        if clear(x + length / 2, walk_far + 5, length / 2):
            _place(f"hb_stoa_{int(x)}", stoa(kit, length, 9.0, 7.2), coll,
                   loc=(x + length / 2, walk_far + 6.0 + 4.5, ground))
            wl = length - 4.0
            _place(f"hb_wh_{int(x)}", warehouse(kit, wl, 16.0, rng.choice((9.5, 11.0, 12.5))), coll,
                   loc=(x + length / 2, walk_far + 6.0 + 9.0 + 9.0, ground))
        x += length + rng.choice((10.0, 14.0, 18.0))

    # the city behind: blocks of houses on the grid, tallest near the waterfront fades
    spacing = 1.0 if detail else 1.6
    count = 0

    def district(x0, x1, y_first):
        nonlocal count
        rows = [(y_first, 12.0), (y_first + 20.0, 12.0)]
        y = y_first + 44.0
        while y < 1400.0:
            rows.append((y, 14.0 if y < 300.0 else 22.0))
            y += 26.0 if y < 300.0 else 48.0
        for (yr, depth) in rows:
            x = x0 + rng.uniform(0.0, 10.0)
            far = yr > 300.0
            while x < x1:
                w = rng.choice((12.0, 14.0, 16.0, 18.0, 22.0)) * (1.8 if far else 1.0)
                if clear(x + w / 2, yr, w / 2):
                    h = rng.choice((8.0, 9.5, 11.0, 12.5, 14.0, 16.0)) + (2.0 if far else 0.0)
                    variant = rng.randrange(6)
                    rows_n = 2 if h < 9 else 3
                    d = rng.choice((12.0, 14.0)) if not far else rng.choice((24.0, 30.0))
                    meshes = house(kit, round(w), round(d), round(h), rows_n, variant)
                    _place(f"hb_house_{count}", meshes, coll, loc=(x + w / 2, yr + d / 2, ground),
                           rot=rng.choice((0.0, math.pi)))
                    count += 1
                x += (w + rng.choice((3.0, 4.0, 6.0, 9.0))) * spacing

    district(-760.0, 2300.0, walk_far + 46.0)
    # the eastern city beyond the cape, behind a sea wall with towers (invention: the walls'
    # seaward course is not known)
    district(-4200.0, -1300.0, -120.0)
    wall = lib.Boxes()
    wall.add(-4300.0, -1250.0, -149.0, -143.0, sea - 2.0, ground + 9.0)
    x = -4280.0
    while x < -1260.0:
        wall.add(x - 5.5, x + 5.5, -153.0, -139.0, sea - 2.0, ground + 14.5)
        x += 95.0
    lib.add("harbour_east_wall", wall.mesh("harbour_east_wall", materials.get("limestone_ashlar")), coll)

    # the royal quarter on the cape: palace wings, a temple front, gardens
    # the palaces stand on a terrace above the harbour (4 m, invented) and rise in three and
    # four storeys, so from the sea the cape reads as one mass behind the Akra
    terrace = lib.Boxes()
    for i, (px, py, w, d, h) in enumerate(((-1000.0, -330.0, 120.0, 48.0, 22.0), (-1010.0, -540.0, 90.0, 60.0, 26.0),
                                           (-990.0, -760.0, 70.0, 44.0, 21.0), (-860.0, -140.0, 160.0, 40.0, 22.0),
                                           (-1080.0, -650.0, 60.0, 70.0, 24.0), (-1090.0, -430.0, 54.0, 80.0, 20.0))):
        terrace.add(px - w / 2 - 6.0, px + w / 2 + 6.0, py - d / 2 - 6.0, py + d / 2 + 6.0, ground - 1.0, ground + 4.0)
        meshes = house(kit, round(w), round(d), round(h), 4, 2 + i)
        _place(f"hb_palace_{i}", meshes, coll, loc=(px, py, ground + 4.0))
        _place(f"hb_palace_crown_{i}", crown(kit, round(w), round(d), round(h), i), coll,
               loc=(px, py, ground + 4.0 + round(h)))
        if i >= 4:
            continue
        if i < 3:
            # a colonnade on the harbour side (+X), facing the water
            _place(f"hb_palace_stoa_{i}", stoa(kit, round(d), 8.0, 7.0), coll,
                   loc=(px + w / 2 + 4.6, py, ground + 4.0), rot=math.pi / 2)
        else:
            _place(f"hb_palace_stoa_{i}", stoa(kit, round(w), 8.0, 7.0), coll, loc=(px, py - d / 2 - 4.6, ground + 4.0))
    lib.add("harbour_palace_terrace", terrace.mesh("harbour_palace_terrace", materials.get("limestone_ashlar")), coll)
    _place("hb_temple_cape", temple(kit, 6, 11, 11.0, 3.4), coll, loc=(-1000.0, -900.0, ground), rot=math.pi * 0.35)
    # the Akra: the walled point of the cape with its towers (Strabo's Lochias "with a royal palace"; towers invented)
    akra = lib.Boxes()
    for tx, ty in ((-1120.0, -880.0), (-1040.0, -985.0), (-930.0, -960.0), (-1150.0, -700.0), (-860.0, -760.0)):
        akra.add(tx - 6.5, tx + 6.5, ty - 6.5, ty + 6.5, ground - 0.5, ground + 25.0)
        akra.add(tx - 7.1, tx + 7.1, ty - 7.1, ty + 7.1, ground + 24.0, ground + 25.6)
    lib.add("harbour_akra", akra.mesh("harbour_akra", materials.get("limestone_ashlar")), coll)
    _place("hb_temple_city", temple(kit, 8, 15, 14.0, 3.8), coll, loc=(-420.0, 160.0, ground), rot=0.0)
    _place("hb_temple_west", temple(kit, 6, 11, 12.0, 3.6), coll, loc=(820.0, 60.0, ground), rot=0.0)

    for i in range(170 if detail else 60):          # the royal gardens: palms against the sunrise
        px = rng.uniform(-1150.0, -820.0)
        py = rng.uniform(-950.0, -260.0)
        if not inside(CAPE, px, py, 12.0):
            continue
        mesh = palm(kit, round(rng.uniform(12.0, 20.0)), i % 4)
        _place(f"hb_palm_{i}", mesh, coll, loc=(px, py, ground), rot=rng.uniform(0, 6.28))
    for i in range(30 if detail else 12):
        px = rng.uniform(-700.0, 1300.0)
        py = rng.uniform(walk_far + 30.0, 400.0)
        if clear(px, py, 8.0):
            mesh = palm(kit, round(rng.uniform(10.0, 16.0)), 4 + i % 3)
            _place(f"hb_palm_c{i}", mesh, coll, loc=(px, py, ground), rot=rng.uniform(0, 6.28))

    # a quay on Pharos island's north shore under the tower, where a merchantman lies moored
    quay = Mesher()
    q = Matrix.Translation((555.0, -1742.8, 0.0)) @ Matrix.Rotation(math.atan2(-27.2, 170.0), 4, 'Z')
    quay.box(-85.0, 85.0, -6.0, 6.0, sea - 4.0, sea + 1.6, matrix=q)
    lib.add("harbour_island_quay", quay.mesh("harbour_island_quay", harbour_weather.shore("limestone_ashlar", 0.8)),
            coll)

    # houses on Pharos island, west of the tower's end of it, which is left to the tower, a
    # few palms and the island quay
    for i in range(40 if detail else 16):
        px = rng.uniform(1050.0, 2800.0)
        py = rng.uniform(-1900.0, -1580.0)
        if not inside(ISLAND, px, py, 15.0):
            continue
        meshes = house(kit, 12, 12, round(rng.uniform(5.0, 8.0)), 2, rng.randrange(6))
        _place(f"hb_island_house_{i}", meshes, coll, loc=(px, py, sea + 2.4), rot=rng.choice((0.0, math.pi / 2)))

    trees = random.Random(ctx.seed + 77)
    for i in range(12 if detail else 6):
        px, py = trees.uniform(640.0, 980.0), trees.uniform(-1760.0, -1580.0)
        if inside(ISLAND, px, py, 14.0):
            _place(f"hb_island_palm_{i}", palm(kit, round(trees.uniform(11.0, 17.0)), i % 4), coll,
                   loc=(px, py, sea + 2.4), rot=trees.uniform(0.0, 6.28))

    if not hall_built:
        # stand-in for the Mouseion's great hall so the city reads whole from the sea (invention)
        hall = D.hall
        reach = hall.nave_width / 2 + hall.aisle_width + hall.wall_thickness
        mass = Mesher()
        eaves = 26.0
        mass.box(-reach, reach, 0.0, hall.length, ground, eaves)
        # a porch of eight columns under a pediment on the face towards the sea
        porch = Mesher()
        n = 8
        spacing = 2 * (reach - 1.5) / (n - 1)
        col_h = eaves - 4.2 - ground
        for i in range(n):
            x = -reach + 1.5 + i * spacing
            porch.prism(10 if detail else 6, 1.0, 0.82, ground, ground + col_h, cx=x, cy=-12.0, flat=False)
        porch.box(-reach - 0.4, reach + 0.4, -13.4, 0.0, ground + col_h, eaves)
        rise = (reach + 0.4) * math.tan(math.radians(14))
        porch.poly(((reach + 0.4, -13.4, eaves), (-reach - 0.4, -13.4, eaves), (0.0, -13.4, eaves + rise)))
        porch.poly(((-reach - 0.4, hall.length, eaves), (reach + 0.4, hall.length, eaves), (0.0, hall.length, eaves + rise)))
        roof = Mesher()
        y0, y1 = (0.0 if approach_built else -14.0), hall.length + 0.6
        roof.quad((-reach - 1.0, y1, eaves - 0.1), (-reach - 1.0, y0, eaves - 0.1), (0.0, y0, eaves + rise + 0.1), (0.0, y1, eaves + rise + 0.1))
        roof.quad((reach + 1.0, y0, eaves - 0.1), (reach + 1.0, y1, eaves - 0.1), (0.0, y1, eaves + rise + 0.1), (0.0, y0, eaves + rise + 0.1))
        lib.add("hb_hall_standin", mass.mesh("hb_hall_standin", materials.get("limestone_ashlar")), coll)
        if not approach_built:                       # the approach builds the real porch
            lib.add("hb_hall_standin_porch", porch.mesh("hb_hall_standin_porch", materials.get("marble_white")), coll)
        lib.add("hb_hall_standin_roof", roof.mesh("hb_hall_standin_roof", materials.get("terracotta")), coll)
    print(f"[harbour] city: {count} houses, {len(kit.cache)} shared building meshes")


def inside(poly, x, y, margin=0.0):
    """Point in polygon (even-odd), shrunk by `margin` by testing four nudged points."""
    def test(px, py):
        hit = False
        n = len(poly)
        for i in range(n):
            x0, y0 = poly[i]
            x1, y1 = poly[(i + 1) % n]
            if (y0 > py) != (y1 > py) and px < x0 + (py - y0) * (x1 - x0) / (y1 - y0):
                hit = not hit
        return hit
    return all(test(x + dx, y + dy) for dx, dy in ((0, 0), (margin, 0), (-margin, 0), (0, margin), (0, -margin)))


def _strip_mesh(name, points, width, z_top, z_foot):
    """A causeway or breakwater along a polyline: flat top, battered sides into the sea."""
    outline_top = _strip(points, width)
    outline_foot = _strip(points, width + 18.0)
    bm = bmesh.new()
    top = [bm.verts.new((x, y, z_top)) for x, y in outline_top]
    foot = [bm.verts.new((x, y, z_foot)) for x, y in outline_foot]
    bm.faces.new(top)
    n = len(top)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((foot[i], foot[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return lib.finish(bm, name, materials.get("limestone_rough"))
