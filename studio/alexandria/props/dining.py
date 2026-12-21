"""Furnishings of the scholars' dining hall: couches round the walls, a low table before each,
kraters, lamp stands and a sideboard with the cups. Owner: ax-syssition.

Evidence, analogy and invention:
  * Couches (klinai) end to end along the walls on a low platform, each with a headrest
    (fulcrum) at the diner's left: the Greek dining room (analogy). Size after the stone
    couches of the Corinth Asklepieion, 1.82 to 1.89 by 0.80 m (analogy). The wooden frame
    on turned legs follows Hellenistic couches with turned legs (analogy); its height,
    mattress and cushions are our design.
  * A three-legged rectangular table before each couch, two legs at one end and one at the
    other (Greek trapeza, analogy). Ptolemy II's pavilion had two tripod tables per couch
    (Kallixeinos in Athenaeus 5.197a); one each here, our choice.
  * The great krater on the axis follows the bronze volute krater from Derveni (90.5 cm,
    late fourth century BCE, analogy); the two working kraters are calyx kraters about
    45 cm tall, after the bronze calyx krater from Vergina (39.8 cm, c. 320 BCE, analogy).
  * Lamp stands with terracotta lamps (the props kit's own, analogy after Etruscan and
    Greek candelabra of 0.9 to 1.4 m); the sideboard and its cups: invention.
It is morning: the couches are made up, the lamps unlit, the room waits for the meal.
"""
import math
import random

import bmesh

from .. import lib, materials
from ..spaces.syssition import plan
from .reading import lamp_stand_mesh, oil_lamp_mesh


class Parts:
    """One bmesh with per-face materials. `use` picks the material for the faces that follow."""

    def __init__(self, names):
        self.bm = bmesh.new()
        self.names = list(names)
        self.mat = 0

    def use(self, name):
        if name not in self.names:
            self.names.append(name)
        self.mat = self.names.index(name)
        return self

    def face(self, verts):
        f = self.bm.faces.new(verts)
        f.material_index = self.mat
        return f

    def box(self, x0, x1, y0, y1, z0, z1, taper=(1.0, 1.0)):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        tx, ty = taper
        new = self.bm.verts.new
        v = [new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                              (cx + (x0 - cx) * tx, cy + (y0 - cy) * ty, z1), (cx + (x1 - cx) * tx, cy + (y0 - cy) * ty, z1),
                              (cx + (x1 - cx) * tx, cy + (y1 - cy) * ty, z1), (cx + (x0 - cx) * tx, cy + (y1 - cy) * ty, z1))]
        for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.face([v[i] for i in f])
        return self

    def lathe(self, profile, segs, at=(0.0, 0.0, 0.0), axis="z"):
        """Revolve (radius, h) pairs about an axis through `at`; caps where the radius is not 0."""
        ox, oy, oz = at
        rings = []
        for r, h in profile:
            ring = []
            for i in range(segs):
                t = 2 * math.pi * i / segs
                c, s = r * math.cos(t), r * math.sin(t)
                ring.append((ox + c, oy + s, oz + h) if axis == "z" else (ox + c, oy + h, oz + s))
            rings.append([self.bm.verts.new(q) for q in ring])
        for low, high in zip(rings, rings[1:]):
            for i in range(segs):
                j = (i + 1) % segs
                self.face((low[i], low[j], high[j], high[i]))
        if profile[0][0] > 1e-5:
            self.face(list(reversed(rings[0])))
        if profile[-1][0] > 1e-5:
            self.face(rings[-1])
        return self

    def tube(self, points, r, segs=8):
        """A round bar through a list of points (a handle, a leg)."""
        from mathutils import Vector
        pts = [Vector(p) for p in points]
        rings = []
        for k, p in enumerate(pts):
            d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
            u = d.orthogonal().normalized()
            w = d.cross(u)
            rings.append([self.bm.verts.new(p + r * (math.cos(2 * math.pi * i / segs) * u + math.sin(2 * math.pi * i / segs) * w))
                          for i in range(segs)])
        for a, b in zip(rings, rings[1:]):
            for i in range(segs):
                j = (i + 1) % segs
                self.face((a[i], a[j], b[j], b[i]))
        self.face(list(reversed(rings[0])))
        self.face(rings[-1])
        return self

    def prism_y(self, outline, y0, y1):
        """Extrude an (x, z) outline along Y."""
        p = [self.bm.verts.new((x, y0, z)) for x, z in outline]
        q = [self.bm.verts.new((x, y1, z)) for x, z in outline]
        self.face(p)
        self.face(list(reversed(q)))
        n = len(outline)
        for i in range(n):
            j = (i + 1) % n
            self.face((p[i], p[j], q[j], q[i]))
        return self

    def mesh(self, name, smooth=35.0, bevel=0.0):
        if bevel > 0:
            try:
                bmesh.ops.bevel(self.bm, geom=list(self.bm.edges), offset=bevel, segments=1, affect="EDGES",
                                clamp_overlap=True)
            except Exception as error:  # pragma: no cover
                print(f"[dining] bevel skipped on {name}: {error}")
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        mesh = lib.finish(self.bm, name, None, smooth_angle=smooth)
        for n in self.names:
            mesh.materials.append(materials.get(n))
        return mesh


# -- the couch ------------------------------------------------------------------------------
LEG = [(0.034, 0.0), (0.05, 0.016), (0.05, 0.045), (0.03, 0.07), (0.042, 0.09), (0.027, 0.115),
       (0.022, 0.2), (0.028, 0.27), (0.046, 0.305), (0.03, 0.335), (0.038, 0.365), (0.052, 0.405),
       (0.052, 0.44), (0.036, 0.46), (0.042, 0.48), (0.042, 0.5)]


def couch_mesh(variant, detail):
    """A kline: its length along local X, the headrest (fulcrum) at -X, feet on z = 0.
    Symmetric across its width, so it serves on any wall."""
    rng = random.Random(41 + variant)
    S = plan().S
    c = S.couch
    L, W, H, M = c.length, c.width, c.height, c.mattress
    cloth = ("wool_red", "linen", "wool_blue", "wool_ochre")[variant % 4]
    pillow = ("linen", "wool_red", "wool_ochre", "wool_blue")[(variant + 1) % 4]
    segs = 12 if detail else 6
    p = Parts(["wood_dark", cloth, pillow, "bronze"])
    p.use("wood_dark")
    rail = H - 0.5
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (L / 2 - 0.06), sy * (W / 2 - 0.06)
            p.lathe(LEG, segs, at=(x, y, 0.0))
            p.box(x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0.5, H)
    for sy in (-1, 1):
        p.box(-L / 2 + 0.02, L / 2 - 0.02, sy * (W / 2 - 0.06) - 0.03, sy * (W / 2 - 0.06) + 0.03, H - rail + 0.02, H)
    for sx in (-1, 1):
        p.box(sx * (L / 2 - 0.06) - 0.03, sx * (L / 2 - 0.06) + 0.03, -W / 2 + 0.06, W / 2 - 0.06, H - rail + 0.02, H)
    # the headrest (fulcrum): a board that rises from the frame and curls out over the end
    x0 = -L / 2
    fulcrum = [(x0 + 0.2, H), (x0 + 0.12, H + 0.06), (x0 + 0.05, H + 0.17), (x0 + 0.0, H + 0.28),
               (x0 - 0.05, H + 0.36), (x0 - 0.11, H + 0.39), (x0 - 0.13, H + 0.35), (x0 - 0.08, H + 0.31),
               (x0 - 0.04, H + 0.24), (x0 - 0.0, H + 0.13), (x0 + 0.03, H + 0.04), (x0 + 0.03, H)]
    p.prism_y(fulcrum, -W / 2 + 0.07, W / 2 - 0.07)
    p.use("bronze")
    for sy in (-1, 1):                         # a bronze medallion on each side of the fulcrum
        y = sy * (W / 2 - 0.05)
        p.lathe([(0.0, -0.012), (0.05, -0.012), (0.055, 0.0), (0.05, 0.012), (0.0, 0.016)], segs,
                at=(x0 + 0.06, y, H + 0.11), axis="y")
    # mattress and pillow
    p.use(cloth)
    p.box(-L / 2 + 0.04, L / 2 - 0.02, -W / 2 + 0.02, W / 2 - 0.02, H - 0.01, H + M, taper=(0.985, 0.95))
    p.use(pillow)
    px0 = -L / 2 + 0.05
    lift = rng.uniform(0.0, 0.02)
    p.box(px0, px0 + 0.42, -W / 2 + 0.07, W / 2 - 0.07, H + M - 0.01, H + M + 0.13 + lift, taper=(0.8, 0.9))
    return p.mesh(f"dining_couch_{variant}", smooth=40.0, bevel=0.008 if detail else 0.0)


def table_mesh(variant, detail):
    """A three-legged table: a thin top, two legs at +X, one at -X, slightly splayed."""
    S = plan().S
    t = S.table
    L, W, H = t.length, t.width, t.height
    p = Parts(["wood_oak"])
    top = 0.032
    p.box(-L / 2, L / 2, -W / 2, W / 2, H - top, H)
    p.box(-L / 2 + 0.05, L / 2 - 0.05, -W / 2 + 0.05, W / 2 - 0.05, H - top - 0.05, H - top)
    legs = [(L / 2 - 0.07, -W / 2 + 0.07, 0.04, -0.03), (L / 2 - 0.07, W / 2 - 0.07, 0.04, 0.03), (-L / 2 + 0.07, 0.0, -0.05, 0.0)]
    for x, y, dx, dy in legs:
        p.tube([(x + dx, y + dy, 0.0), (x + dx * 0.5, y + dy * 0.5, H * 0.35), (x, y, H - top)], 0.022, 8 if detail else 5)
        p.lathe([(0.0, 0.0), (0.035, 0.0), (0.034, 0.03), (0.0, 0.05)], 8 if detail else 5, at=(x + dx, y + dy, 0.0))
    return p.mesh(f"dining_table_{variant}", smooth=40.0, bevel=0.004 if detail else 0.0)


# -- vessels --------------------------------------------------------------------------------
VOLUTE_KRATER = [(0.0, 0.0), (0.17, 0.0), (0.17, 0.022), (0.15, 0.04), (0.115, 0.055), (0.09, 0.085),
                 (0.072, 0.12), (0.07, 0.15), (0.095, 0.17), (0.16, 0.215), (0.225, 0.29), (0.268, 0.38),
                 (0.285, 0.46), (0.278, 0.52), (0.25, 0.56), (0.212, 0.6), (0.196, 0.63), (0.2, 0.7),
                 (0.22, 0.765), (0.25, 0.82), (0.282, 0.86), (0.3, 0.876), (0.3, 0.894), (0.284, 0.9),
                 (0.27, 0.886), (0.242, 0.836), (0.205, 0.74), (0.0, 0.7)]

CALYX_KRATER = [(0.0, 0.0), (0.1, 0.0), (0.1, 0.018), (0.068, 0.035), (0.05, 0.07), (0.075, 0.095),
                (0.125, 0.14), (0.16, 0.2), (0.172, 0.24), (0.19, 0.3), (0.212, 0.38), (0.232, 0.44),
                (0.236, 0.452), (0.222, 0.448), (0.2, 0.38), (0.0, 0.24)]


def krater_mesh(kind, detail):
    segs = 40 if detail else 16
    p = Parts(["bronze"])
    if kind == "volute":
        p.lathe(VOLUTE_KRATER, segs)
        for s in (-1, 1):                     # volute handles rising above the rim
            p.tube([(s * 0.22, 0.0, 0.54), (s * 0.3, 0.0, 0.59), (s * 0.34, 0.0, 0.68), (s * 0.35, 0.0, 0.8),
                    (s * 0.335, 0.0, 0.9)], 0.022, 8 if detail else 5)
            p.lathe([(0.0, -0.035), (0.07, -0.035), (0.078, 0.0), (0.07, 0.035), (0.0, 0.035)], 16 if detail else 8,
                    at=(s * 0.31, 0.0, 0.965), axis="y")
            p.lathe([(0.0, -0.05), (0.035, -0.05), (0.035, 0.05), (0.0, 0.05)], 10 if detail else 6,
                    at=(s * 0.31, 0.0, 0.965), axis="y")
    else:
        p.lathe(CALYX_KRATER, segs)
        for s in (-1, 1):                     # two small handles low on the bowl, turned up
            p.tube([(s * 0.13, -0.06, 0.15), (s * 0.2, -0.05, 0.2), (s * 0.21, 0.0, 0.22), (s * 0.2, 0.05, 0.2),
                    (s * 0.13, 0.06, 0.15)], 0.012, 6)
    return p.mesh(f"dining_krater_{kind}", smooth=50.0)


def stand_mesh(detail):
    """A marble base for the great krater: a moulded square plinth."""
    p = Parts(["marble_white"])
    p.box(-0.42, 0.42, -0.42, 0.42, 0.0, 0.08)
    p.box(-0.36, 0.36, -0.36, 0.36, 0.08, 0.12)
    p.box(-0.3, 0.3, -0.3, 0.3, 0.12, 0.4, taper=(0.96, 0.96))
    p.box(-0.35, 0.35, -0.35, 0.35, 0.4, 0.44)
    p.box(-0.39, 0.39, -0.39, 0.39, 0.44, 0.48)
    return p.mesh("dining_krater_stand", smooth=None, bevel=0.006 if detail else 0.0)


def tripod_mesh(detail):
    """A low bronze tripod stand for a working krater."""
    p = Parts(["bronze"])
    seg = 8 if detail else 5
    p.lathe([(0.17, 0.0), (0.19, 0.012), (0.19, 0.03), (0.17, 0.035), (0.17, 0.0)], 20 if detail else 10, at=(0.0, 0.0, 0.42))
    for i in range(3):
        a = 2 * math.pi * i / 3
        c, s = math.cos(a), math.sin(a)
        p.tube([(0.27 * c, 0.27 * s, 0.0), (0.22 * c, 0.22 * s, 0.2), (0.18 * c, 0.18 * s, 0.43)], 0.016, seg)
        p.lathe([(0.0, 0.0), (0.03, 0.0), (0.028, 0.025), (0.0, 0.04)], seg, at=(0.27 * c, 0.27 * s, 0.0))
    return p.mesh("dining_tripod", smooth=40.0)


def sideboard_mesh(detail):
    """A marble serving table on two slab supports (our design)."""
    p = Parts(["marble_white"])
    L, W, H = 2.8, 0.75, 0.92
    p.box(-L / 2, L / 2, -W / 2, W / 2, H - 0.08, H)
    for s in (-1, 1):
        x = s * (L / 2 - 0.3)
        p.box(x - 0.09, x + 0.09, -W / 2 + 0.06, W / 2 - 0.06, 0.06, H - 0.08)
        p.box(x - 0.16, x + 0.16, -W / 2 + 0.03, W / 2 - 0.03, 0.0, 0.07)
    return p.mesh("dining_sideboard", smooth=None, bevel=0.008 if detail else 0.0)


def cup_mesh(detail):
    """A kantharos-like cup on a stem, two handles."""
    p = Parts(["bronze"])
    segs = 16 if detail else 8
    p.lathe([(0.0, 0.0), (0.035, 0.0), (0.035, 0.006), (0.012, 0.02), (0.01, 0.04), (0.05, 0.065), (0.06, 0.1),
             (0.056, 0.102), (0.046, 0.07), (0.0, 0.055)], segs)
    for s in (-1, 1):
        p.tube([(s * 0.05, 0.0, 0.07), (s * 0.085, 0.0, 0.1), (s * 0.08, 0.0, 0.125), (s * 0.058, 0.0, 0.1)], 0.005, 5)
    return p.mesh("dining_cup", smooth=50.0)


def jug_mesh(detail):
    """An oinochoe: round body, narrow neck, trefoil-ish mouth, one handle."""
    p = Parts(["bronze"])
    segs = 18 if detail else 8
    p.lathe([(0.0, 0.0), (0.05, 0.0), (0.05, 0.01), (0.08, 0.05), (0.098, 0.1), (0.092, 0.15), (0.06, 0.2),
             (0.03, 0.23), (0.028, 0.26), (0.045, 0.29), (0.04, 0.295), (0.022, 0.27), (0.0, 0.25)], segs)
    p.tube([(-0.03, 0.0, 0.28), (-0.085, 0.0, 0.29), (-0.1, 0.0, 0.22), (-0.088, 0.0, 0.15)], 0.009, 6)
    return p.mesh("dining_jug", smooth=50.0)


# -- placing ---------------------------------------------------------------------------------
def couch_slots(p):
    """(x, y, yaw, nx, ny) of every couch, centred on the platform, its headrest at the
    diner's left as he faces the room, so the couches run on round the room."""
    S = p.S
    c, plat, door = S.couch, S.platform, S.door
    inset = 0.06 + c.width / 2
    gap = (p.yc - door.width / 2 - 0.62, p.yc + door.width / 2 + 0.62)
    slots = []

    def run(a0, a1, fixed, normal, along):
        n = int((a1 - a0) // c.pitch)
        margin = (a1 - a0 - n * c.pitch) / 2
        nx, ny = normal
        lx, ly = -ny, nx                      # the diner's left
        yaw = math.atan2(-ly, -lx)
        for i in range(n):
            a = a0 + margin + (i + 0.5) * c.pitch
            x, y = (a, fixed) if along == "x" else (fixed, a)
            slots.append((x, y, yaw, nx, ny))

    dp = plat.depth
    run(p.hx0 + dp, p.hx1 - dp, p.hy0 + inset, (0.0, 1.0), "x")
    run(p.hx0 + dp, p.hx1 - dp, p.hy1 - inset, (0.0, -1.0), "x")
    run(p.hy0 + dp, p.hy1 - dp, p.hx1 - inset, (-1.0, 0.0), "y")
    run(p.hy0 + dp, gap[0], p.hx0 + inset, (1.0, 0.0), "y")
    run(gap[1], p.hy1 - dp, p.hx0 + inset, (1.0, 0.0), "y")
    return slots


def build(ctx):
    p = plan()
    S = p.S
    detail = ctx.detail
    rng = random.Random(ctx.seed * 31 + 7)
    coll = lib.collection("syssition_dining")
    f = p.f
    plat = S.platform
    couches = [couch_mesh(v, detail) for v in range(4)]
    tables = [table_mesh(v, detail) for v in range(1)]
    cup, jug = cup_mesh(detail), jug_mesh(detail)
    reach = S.couch.width / 2 + S.table.gap + S.table.width / 2
    count = 0
    for k, (x, y, yaw, nx, ny) in enumerate(couch_slots(p)):
        lib.add(f"dining_couch_{k:02d}", couches[rng.randrange(4)], coll, loc=(x, y, f + plat.height),
                rot=(0.0, 0.0, yaw + rng.uniform(-0.006, 0.006)))
        tx, ty = x + nx * reach + rng.uniform(-0.03, 0.03), y + ny * reach + rng.uniform(-0.03, 0.03)
        lib.add(f"dining_table_{k:02d}", tables[0], coll, loc=(tx, ty, f), rot=(0.0, 0.0, yaw + rng.uniform(-0.04, 0.04)))
        count += 2
        if rng.random() < 0.3:                # a cup set out already, here and there
            h = S.table.height
            lib.add(f"dining_cup_{k:02d}", cup, coll, loc=(tx + rng.uniform(-0.2, 0.2), ty + rng.uniform(-0.08, 0.08), f + h),
                    rot=(0.0, 0.0, rng.uniform(0, 6.28)))
            count += 1

    # the great krater on the axis, mid-hall; two working kraters on tripods nearer the ends
    mid = (p.cx0 + p.cx1) / 2
    stand = stand_mesh(detail)
    lib.add("dining_krater_stand", stand, coll, loc=(mid, p.yc, f))
    lib.add("dining_krater_great", krater_mesh("volute", detail), coll, loc=(mid, p.yc, f + 0.48), rot=(0.0, 0.0, 0.3))
    calyx, tripod = krater_mesh("calyx", detail), tripod_mesh(detail)
    for i, x in enumerate((p.cx0 + 2 * S.module, p.cx1 - 2 * S.module)):
        lib.add(f"dining_tripod_{i}", tripod, coll, loc=(x, p.yc, f), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
        lib.add(f"dining_krater_{i}", calyx, coll, loc=(x, p.yc, f + 0.455), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
    count += 7

    # the sideboard at the far end, with cups in rows and jugs
    side = sideboard_mesh(detail)
    sx = p.cx1 - 1.4
    lib.add("dining_sideboard", side, coll, loc=(sx, p.yc, f), rot=(0.0, 0.0, math.pi / 2))
    for i in range(14):
        cx = sx + rng.uniform(-0.25, 0.25)
        cy = p.yc - 1.25 + i * 0.18
        lib.add(f"dining_side_cup_{i:02d}", cup, coll, loc=(cx, cy, f + 0.92), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
    for i, dy in enumerate((-0.9, -0.3, 0.45, 1.05)):
        lib.add(f"dining_jug_{i}", jug, coll, loc=(sx + rng.uniform(-0.15, 0.15), p.yc + dy, f + 0.92),
                rot=(0.0, 0.0, rng.uniform(0, 6.28)))
    count += 19

    # lamp stands: beside every other column of the long colonnades, on the ambulatory side,
    # and four tall ones round the great krater. Morning: unlit.
    stand_low, stand_tall = lamp_stand_mesh(detail), lamp_stand_mesh(detail, height=1.95)
    lamp = oil_lamp_mesh(detail)
    for side, y in ((-1, p.cy0 - 1.0), (1, p.cy1 + 1.0)):
        for i, x in enumerate(p.xs[1:-1:2]):
            lib.add(f"dining_lamp_stand_{side:+d}{i}", stand_low, coll, loc=(x, y, f), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
            lib.add(f"dining_lamp_{side:+d}{i}", lamp, coll, loc=(x, y, f + 1.32), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
            count += 2
    for i, (dx, dy) in enumerate(((-2.6, -2.2), (-2.6, 2.2), (2.6, -2.2), (2.6, 2.2))):
        lib.add(f"dining_tall_stand_{i}", stand_tall, coll, loc=(mid + dx, p.yc + dy, f), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
        lib.add(f"dining_tall_lamp_{i}", lamp, coll, loc=(mid + dx, p.yc + dy, f + 1.95), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
        count += 2
    print(f"[dining] {count} objects")
