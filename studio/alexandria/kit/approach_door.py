"""The great door's leaves, their pivots and the worn threshold. Owner: the approach session.

Evidence, analogy and invention:
  * Cedar plated with bronze: Egyptian temple inscriptions describe great doors of cedar
    mounted with copper or gold, and the bronze-plated leaves of the Pantheon still turn in
    Rome (analogy for both). Studded rails and stiles and a lion-head ring at hand height
    follow the marble doors of the Macedonian chamber tombs (Vergina, Lefkadia; 4th to 3rd
    century BCE), which copy studded doors (analogy). Panel layout and sizes: our design.
  * Pivots: Greek and Roman doors turned on pivots in sockets and had no hinges. Here each
    leaf has a round hanging stile shod in bronze at the foot and the head (analogy).
  * The threshold: one raised block of red granite that the leaves close against, its
    middle worn hollow and its arrises rounded by feet (invention after worn temple sills).

Frame: the hall frame. The leaves hang just inside the wall's inner face (y = 0), on
pivot axes 0.10 m inside the reveal linings (x = +/-2.97, y = 0.30), so the round stiles
tuck behind the jambs, and stand 0.12 m taller than the opening,
behind the shell's inner frame. The left leaf is shut. The right leaf stands open 70
degrees into the hall, leaving a 2 m slot on the axis.
"""
import math
import random

from .. import lib
from ..config import D
from .approach_kit import Builder

T = 0.15                 # half the leaf's thickness: the hanging stile's radius
PLATE = 0.025            # bronze sheet over the cedar core
RAISE = 0.035            # rails and stiles stand proud of the sheet


def build(ctx, coll):
    hall = D.hall
    w = hall.entrance.door_width / 2 - 0.03          # inside the reveal linings
    h = hall.entrance.door_height
    pivot_x, pivot_y = w - T + 0.05, 0.30         # the round stiles tuck 2 cm behind the jambs
    foot = 0.016                                     # top of the socket plates
    height = h + 0.12 - foot
    detail = ctx.detail
    door = D.approach.get("door") or {}
    opening = (float(door.get("open_right", 70.0)), float(door.get("open_left", 0.0)))
    for tag, hand, angle in (("R", 1, -opening[0]), ("L", -1, opening[1])):
        mesh = leaf(f"approach_door_leaf_{tag}", pivot_x, height, detail, hand)
        lib.add(f"approach_door_leaf_{tag}", mesh, coll, loc=(hand * pivot_x, pivot_y, foot),
                rot=(0.0, 0.0, math.radians(angle)))
    hardware = Builder("approach_door_pivots", seed=92).use("bronze")
    for s in (-1, 1):
        x = s * pivot_x
        # the socket plate on the hall floor and the strap that holds the top pivot
        hardware.block().lathe([(0.001, 0.0), (0.27, 0.0), (0.27, 0.010), (0.245, foot), (0.001, foot)],
                               24 if detail else 10, centre=(x, pivot_y, 0.0), smooth=False)
        hardware.block().cbox(x - 0.22, x + 0.22, 0.105, pivot_y + 0.2, h + 0.12, h + 0.42, 0.012)
    lib.add("approach_door_pivots", hardware.mesh(), coll)
    lib.add("approach_door_sill", sill(hall, detail), coll)


def leaf(name, width, height, detail, hand):
    """One leaf in its own frame: the pivot axis is the local z axis, the leaf reaches
    `width` along -x (hand 1, a right leaf) or +x (hand -1), and its outer face looks
    down -y. Cedar core, bronze sheets, a raised frame of stiles and rails with fielded
    panels on both faces, and on the outer face rows of studs and a lion-head ring."""
    b = Builder(name, seed=93 if hand > 0 else 94)
    rng = random.Random(95 if hand > 0 else 96)
    segs = (8, 16, 24)[detail]

    def box(u0, u1, v0, v1, z0, z1, bevel=0.0):
        xa, xb = -hand * u0, -hand * u1
        if bevel > 0:
            b.cbox(xa, xb, v0, v1, z0, z1, bevel)
        else:
            b.box(xa, xb, v0, v1, z0, z1)

    # the cedar core, its meeting edge a little behind the sheets
    b.use("cedar").block()
    box(0.0, width - 0.012, -T + PLATE, T - PLATE, 0.0, height)
    b.use("bronze")
    for s in (-1, 1):
        b.block()
        box(0.0, width, s * (T - PLATE), s * T, 0.0, height)
    # the round hanging stile and its shoes
    b.block().lathe([(0.001, 0.0), (T, 0.0), (T, height), (0.001, height)], segs, smooth=True)
    for z0, sign in ((0.0, 1), (height, -1)):
        b.block().lathe([(0.001, z0), (T + 0.03, z0), (T + 0.03, z0 + sign * 0.28), (T + 0.012, z0 + sign * 0.33),
                         (0.001, z0 + sign * 0.33)], segs, smooth=True)

    # stiles full height; rails between them
    hang = (0.10, 0.52)
    meet = (width - 0.40, width)
    mid = (hang[1] + meet[0]) / 2
    centre = (mid - 0.17, mid + 0.17)
    columns = ((hang[1], centre[0]), (centre[1], meet[0]))
    rails = [(0.0, 0.70), (1.30, 1.90)]
    rows = 5
    span = (height - 0.70 - 1.90 - (rows - 1) * 0.34) / rows
    z = 1.90
    for r in range(rows - 1):
        z += span
        rails.append((z, z + 0.34))
        z += 0.34
    rails.append((height - 0.70, height))
    panels = [(0.70, 1.30)]
    for (_, a), (c, _) in zip(rails[1:], rails[2:]):
        panels.append((a, c))

    for s in (-1, 1):
        v0, v1 = s * T, s * (T + RAISE)
        for u0, u1 in (hang, centre, meet):
            b.block()
            box(u0, u1, v0, v1, 0.0, height, 0.012)
        for z0, z1 in rails:
            for u0, u1 in columns:
                b.block()
                box(u0, u1, v0, v1, z0, z1, 0.012)
        # fielded panels: a raised field inset from the frame
        for z0, z1 in panels:
            for u0, u1 in columns:
                inset = min(0.12, (z1 - z0) * 0.25)
                b.block()
                box(u0 + 0.12, u1 - 0.12, v0, s * (T + 0.02), z0 + inset, z1 - inset, 0.015)

    if detail:
        # studs down the middle of every stile and rail on the outer face
        face = -(T + RAISE)
        studs = []
        for u0, u1 in (hang, centre, meet):
            n = int((height - 0.5) / 0.34)
            for i in range(n):
                studs.append(((u0 + u1) / 2, 0.25 + (height - 0.5) * (i + 0.5) / n))
        for z0, z1 in rails:
            for u0, u1 in columns:
                n = max(1, int((u1 - u0) / 0.3))
                for i in range(n):
                    studs.append((u0 + (u1 - u0) * (i + 0.5) / n, (z0 + z1) / 2))
        seg = 6 if detail == 1 else 8
        boss_u, boss_z = (columns[1][0] + columns[1][1]) / 2, 1.60
        for u, zc in studs:
            if zc > height - 0.3 or (abs(u - boss_u) < 0.26 and abs(zc - boss_z) < 0.25):
                continue
            r = 0.055 * rng.uniform(0.96, 1.04)
            b.block().lathe([(r, 0.0), (r * 0.92, -0.02), (r * 0.62, -0.037), (0.001, -0.045)], seg,
                            centre=(-hand * u, face, zc), axis="y", smooth=True)
        # the lion-head boss and its ring, at hand height on the meeting side
        u, zc = boss_u, boss_z
        b.block().lathe([(0.17, 0.0), (0.17, -0.025), (0.14, -0.055), (0.09, -0.09), (0.04, -0.11),
                         (0.001, -0.115)], segs, centre=(-hand * u, face, zc), axis="y", smooth=True)
        ring_r, tube = 0.20, 0.028
        loop = [(ring_r + tube * math.cos(2 * math.pi * k / 10), tube * math.sin(2 * math.pi * k / 10))
                for k in range(11)]
        b.block().lathe(loop, segs + 8, centre=(-hand * u, face - 0.07, zc - ring_r), axis="y", smooth=True,
                        caps=False)
    return b.mesh()


def sill(hall, detail):
    """The threshold: one raised granite block across the opening and the wall, worn hollow
    in the middle and rounded on both arrises; it encloses the shell's flat threshold."""
    w = hall.entrance.door_width / 2
    x0, x1 = -w - 0.30, w + 0.30
    y0, y1 = -hall.wall_thickness - 0.05, 0.08
    z0, rise = -0.35, 0.06
    depth = y1 - y0
    rng = random.Random(97)
    b = Builder("approach_door_sill", seed=98).use("granite_red").block()

    nx = 48 if detail else 10
    xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]
    arris = [0.0, 0.004, 0.011, 0.02, 0.032, 0.045] if detail else [0.0, 0.02]
    inner = [0.06 + (depth - 0.12) * k / 8 for k in range(9)] if detail else [depth / 2]
    ds = arris + inner + [depth - d for d in reversed(arris)]
    bumps = [rng.uniform(-0.0015, 0.0015) for _ in range(len(xs) * len(ds))]

    def height(i, j):
        x, d = xs[i], ds[j]
        path = math.exp(-(x / 1.5) ** 2)
        wear = 0.026 * path * (0.65 + 0.35 * math.sin(math.pi * d / depth))
        r = 0.012 + 0.03 * path
        edge = min(d, depth - d)
        drop = r - math.sqrt(max(0.0, r * r - (r - edge) ** 2)) if edge < r else 0.0
        return rise - wear - drop + (bumps[i * len(ds) + j] if 0 < j < len(ds) - 1 else 0.0)

    top = [[b.verts([(xs[i], y0 + ds[j], height(i, j))])[0] for j in range(len(ds))] for i in range(len(xs))]
    low = [b.verts([(x, y0, z0), (x, y1, z0)]) for x in xs]
    for i in range(nx):
        for j in range(len(ds) - 1):
            b.face((top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]))
        b.face((low[i][0], low[i + 1][0], top[i + 1][0], top[i][0]))
        b.face((top[i][-1], top[i + 1][-1], low[i + 1][1], low[i][1]))
        b.face((low[i][1], low[i + 1][1], low[i + 1][0], low[i][0]))
    b.face([low[0][0]] + [top[0][j] for j in range(len(ds))] + [low[0][1]])
    b.face([low[nx][1]] + [top[nx][j] for j in reversed(range(len(ds)))] + [low[nx][0]])
    return b.mesh()
