"""The common dining hall (syssition) of the scholars of the Mouseion.

Owner: ax-syssition. True size, hall frame (metres, Z up, +Y towards the great hall, the
morning sun on the -X side). Every number is in dimensions.json, block "syssition".

Evidence, analogy and invention:
  * Attested: the Mouseion had a large house (oikos megas) in which its scholars took their
    meals together, the syssition of the philologoi who share the Mouseion (Strabo 17.1.8,
    Augustan date). Nothing survives of it: plan, size and place are unknown.
  * Analogy, the type: Vitruvius' Egyptian oecus (6.3.9), a dining hall whose inner
    columns carry an architrave, a ceiling from there to the outer walls with an open walk
    on top, and over the lower columns a second order one quarter smaller with windows
    between them, "like a basilica". The plan is twice as long as it is wide, his rule
    for dining rooms (6.3.8). Kallixeinos' Thalamegos of Ptolemy IV had an Egyptian-style
    dining room (Athenaeus 5.206a), so the type belongs to the Ptolemaic court.
  * Analogy, the scale: rooms for 15 to 31 couches in the palace at Aigai (the largest
    about 17 m clear), 100 couches round Ptolemy II's banqueting pavilion (Kallixeinos in
    Athenaeus 5.196-197), and the Hypostyle Hall on Delos (c. 208 BCE, 56 by 34 m) for a
    Hellenistic hall lit from above. 58 couches here: our design, as is everything else.
  * Analogy, the room: couches end to end along the walls on a low platform, a table in
    front of each, the door in the middle of the short side (Greek dining rooms); walls in
    the masonry style of Hellenistic interiors (a red dado and a white string course, as
    in the Shatby and Mustafa Kamil tombs of Alexandria). Invention: the vestibule, the
    windows in the outer walls, all colours and sizes.
  * The place: west of the walk, entered from its west stoa through the approach's door
    k = walk_door. Our design (the lead's brief), opposite the exedra on the east side.
"""
import math
import random

import bpy

from .. import lib
from ..config import D, stations
from ..kit import orders
from ..kit.approach_kit import Builder, pave

MARBLE = "marble_white"
ASHLAR = "limestone_ashlar"
ROUGH = "limestone_rough"


class Plan(dict):
    """Every derived coordinate of the hall, computed once from dimensions.json."""

    __getattr__ = dict.__getitem__


def plan():
    """The layout the space and its furnishings share (props/dining.py reads it too)."""
    S = D.syssition
    at = stations()
    W = D.walk
    yc = at.walk_far + (S.walk_door + 1) * W.bay          # axis of the approach's door
    x_wall = W.width / 2 + W.stoa_depth + 0.9              # outer face of the walk's west wall
    f = S.floor
    vx0, vx1 = x_wall, x_wall + S.vestibule.depth
    hx0 = vx1 + S.wall                                      # inner face of the east wall
    hx1 = hx0 + S.interior.length
    hy0, hy1 = yc - S.interior.width / 2, yc + S.interior.width / 2
    a = S.ambulatory
    cx0, cx1, cy0, cy1 = hx0 + a, hx1 - a, hy0 + a, hy1 - a
    bays = round((cx1 - cx0) / S.module)
    xs = [cx0 + i * S.module for i in range(bays + 1)]
    ends = round((cy1 - cy0) / S.end_bay)
    ys = [cy0 + j * (cy1 - cy0) / ends for j in range(ends + 1)]
    lc, le, uc, ue = S.lower_column, S.lower_entablature, S.upper_column, S.upper_entablature
    z_lt = f + lc.height + le.architrave + le.frieze + le.cornice     # lower entablature top
    z_ub = z_lt                                                        # upper column base
    z_ut = z_ub + uc.height + ue.architrave + ue.frieze + ue.cornice  # upper entablature top
    return Plan(S=S, yc=yc, f=f, x_wall=x_wall, vx0=vx0, vx1=vx1, hx0=hx0, hx1=hx1, hy0=hy0, hy1=hy1,
                cx0=cx0, cx1=cx1, cy0=cy0, cy1=cy1, xs=xs, ys=ys, z_lt=z_lt, z_ub=z_ub, z_ut=z_ut,
                ground=at.ground)


def build(ctx):
    p = plan()
    coll = lib.collection("syssition")
    detail = ctx.detail
    rng = random.Random(ctx.seed * 29 + 5)
    shell(ctx, coll, p, rng)
    colonnades(ctx, coll, p)
    clerestory(ctx, coll, p)
    ceilings(ctx, coll, p, rng)
    floors(ctx, coll, p, rng, detail)
    inside = camera_inside(ctx, p)
    if inside:
        portals(coll, p)
        if ctx.preset.volumes and not ctx.clay and ctx.shot.get("syssition_air", 0.0) > 0.0:
            air(ctx, coll, p)


def camera_inside(ctx, p):
    cam = ctx.shot.get("camera")
    if not cam:
        return False
    x, y, _ = cam.pos
    return p.vx0 < x < p.hx1 and p.hy0 < y < p.hy1


# -- walls ----------------------------------------------------------------------------------
def wall(b, along, a0, a1, c0, c1, z0, z1, holes=()):
    """A wall running along `along` ('x' or 'y') from a0 to a1, c0..c1 thick across, with
    rectangular holes (h0, h1, hz0, hz1). Built from plain pieces round the holes."""
    def put(u0, u1, w0, w1):
        if u1 - u0 < 1e-3 or w1 - w0 < 1e-3:
            return
        if along == "x":
            b.box(u0, u1, c0, c1, w0, w1)
        else:
            b.box(c0, c1, u0, u1, w0, w1)
    holes = sorted(holes)
    a = a0
    for h0, h1, hz0, hz1 in holes:
        put(a, h0, z0, z1)
        put(h0, h1, z0, hz0)
        put(h0, h1, hz1, z1)
        a = h1
    put(a, a1, z0, z1)


def shell(ctx, coll, p, rng):
    S = p.S
    f, t = p.f, S.wall
    detail = ctx.detail
    top = p.z_lt + 1.1                      # parapet of the terrace over the ambulatory
    base = p.ground - 0.6                   # foundations, below the sand outside
    door = S.door
    yc = p.yc

    # outer walls: limestone masses the material library jointed; the room faces get stucco
    b = Builder("syssition_walls", seed=61).use(ASHLAR).plain()
    win_w, win_z0, win_z1 = 1.1, f + 6.6, f + 8.8
    side_holes = [(x + S.module / 2 - win_w / 2, x + S.module / 2 + win_w / 2, win_z0, win_z1) for x in p.xs[:-1]]
    for c0, c1 in ((p.hy0 - t, p.hy0), (p.hy1, p.hy1 + t)):
        wall(b, "x", p.hx0 - t, p.hx1 + t, c0, c1, base, top, side_holes)
    wall(b, "y", p.hy0, p.hy1, p.hx1, p.hx1 + t, base, top)
    door_hole = [(yc - door.width / 2, yc + door.width / 2, f, f + door.height)]
    wall(b, "y", p.hy0, p.hy1, p.hx0 - t, p.hx0, base, top, door_hole)

    # the vestibule: two side walls from the walk's wall to the hall, a ceiling and a roof
    v = S.vestibule
    vy0, vy1 = yc - v.width / 2, yc + v.width / 2
    vtop = f + v.height + 0.8
    light = [(p.vx0 + 2.0, p.vx1 - 2.0, f + v.height - 2.6, f + v.height - 0.9)]
    wall(b, "x", p.vx0, p.vx1, vy1, vy1 + t, base, vtop, light)
    wall(b, "x", p.vx0, p.vx1, vy0 - t, vy0, base, vtop)
    b.box(p.vx0, p.vx1, vy0 - t, vy1 + t, f + v.height + 0.25, vtop)
    # socle round the outside, where the walls meet the ground
    g = p.ground - 0.42
    b.use(ROUGH)
    for x0, x1, y0, y1 in ((p.hx0 - t - 0.35, p.hx1 + t + 0.35, p.hy0 - t - 0.35, p.hy0 - t),
                           (p.hx0 - t - 0.35, p.hx1 + t + 0.35, p.hy1 + t, p.hy1 + t + 0.35),
                           (p.hx1 + t, p.hx1 + t + 0.35, p.hy0 - t, p.hy1 + t)):
        b.block().cbox(x0, x1, y0, y1, g - 0.2, f - 0.35, 0.02)
    b.use(ASHLAR).plain()
    # terrace parapet coping
    b.use(MARBLE)
    for x0, x1, y0, y1 in ((p.hx0 - t - 0.06, p.hx1 + t + 0.06, p.hy0 - t - 0.06, p.hy0 + 0.06),
                           (p.hx0 - t - 0.06, p.hx1 + t + 0.06, p.hy1 - 0.06, p.hy1 + t + 0.06),
                           (p.hx0 - t - 0.06, p.hx0 + 0.06, p.hy0, p.hy1),
                           (p.hx1 - 0.06, p.hx1 + t + 0.06, p.hy0, p.hy1)):
        b.block().cbox(x0, x1, y0, y1, top, top + 0.18, 0.02)
    # window sills
    for c, s in ((p.hy0 - t, -1), (p.hy1, 1)):
        for h0, h1, z0, _ in side_holes:
            b.block().cbox(h0 - 0.12, h1 + 0.12, c - 0.08 if s < 0 else c - 0.04, c + t + 0.04 if s < 0 else c + t + 0.08,
                           z0 - 0.14, z0, 0.012)
    lib.add("syssition_walls", b.mesh(), coll)

    room_faces(ctx, coll, p, side_holes)
    doorway(ctx, coll, p)


def room_faces(ctx, coll, p, side_holes):
    """Masonry-style finish on the room side of the walls: a red dado above the couch
    platform, a white string course, a band of plain white stucco up to the ceiling."""
    S = p.S
    f = p.f
    plat = S.platform
    door = S.door
    yc = p.yc
    zc = p.z_lt - 0.67                     # underside of the ambulatory ceiling boards
    d, zd0, zd1, zs1 = 0.03, f + plat.height, f + 1.75, f + 1.92
    b = Builder("syssition_room_faces", seed=62)
    door_gap = (yc - door.width / 2 - 0.62, yc + door.width / 2 + 0.62)

    def run(along, a0, a1, c, inward, gaps=(), holes=()):
        c0, c1 = sorted((c, c + inward * d))
        s0, s1 = sorted((c, c + inward * (d + 0.045)))
        pieces = [(a0, a1)]
        for g0, g1 in gaps:
            pieces = [q for a, z in pieces for q in ((a, min(z, g0)), (max(a, g1), z)) if q[1] - q[0] > 1e-3]
        for a, z in pieces:
            b.use("stucco_red").plain()
            wall(b, along, a, z, c0, c1, zd0, zd1)
            b.use("stucco_white").block()
            wall(b, along, a, z, s0, s1, zd1, zs1)
        b.use("stucco_white").plain()
        wall(b, along, a0, a1, c0, c1, zs1, zc, [h for h in holes if h[3] <= zc + 1e-3])

    run("x", p.hx0, p.hx1, p.hy0, 1, holes=side_holes)
    run("x", p.hx0, p.hx1, p.hy1, -1, holes=side_holes)
    run("y", p.hy0, p.hy1, p.hx1, -1)
    run("y", p.hy0, p.hy1, p.hx0, 1, gaps=[door_gap], holes=[(yc - door.width / 2, yc + door.width / 2, f, f + door.height)])
    # the vestibule's own faces
    v = S.vestibule
    vy0, vy1 = yc - v.width / 2, yc + v.width / 2
    b.use("stucco_red").plain()
    for c, s in ((vy0, 1), (vy1, -1)):
        c0, c1 = sorted((c, c + s * d))
        wall(b, "x", p.vx0, p.vx1, c0, c1, f, f + 1.6)
    b.use("stucco_white").plain()
    for c, s in ((vy0, 1), (vy1, -1)):
        c0, c1 = sorted((c, c + s * d))
        holes = [(p.vx0 + 2.0, p.vx1 - 2.0, f + v.height - 2.6, f + v.height - 0.9)] if s < 0 else []
        wall(b, "x", p.vx0, p.vx1, c0, c1, f + 1.6, f + v.height, holes)
    lib.add("syssition_room_faces", b.mesh(), coll)


def doorway(ctx, coll, p):
    """The great door between the vestibule and the hall: marble frame on both faces, a
    granite threshold, a hood moulding on consoles towards the vestibule."""
    S = p.S
    f, t = p.f, S.wall
    door = S.door
    yc = p.yc
    y0, y1 = yc - door.width / 2, yc + door.width / 2
    z1 = f + door.height
    b = Builder("syssition_doorway", seed=63).use(MARBLE)
    for face, s in ((p.hx0 - t, -1), (p.hx0, 1)):
        xa, xb = sorted((face, face + s * 0.14))
        b.block().cbox(xa, xb, y0 - 0.62, y0, f, z1, 0.02)
        b.block().cbox(xa, xb, y1, y1 + 0.62, f, z1, 0.02)
        b.block().cbox(xa, xb, y0 - 0.62, y1 + 0.62, z1, z1 + 0.78, 0.02)
        xa2, xb2 = sorted((face, face + s * 0.2))
        b.block().cbox(xa2, xb2, y0 - 0.7, y1 + 0.7, z1 + 0.78, z1 + 0.9, 0.015)
    # hood on the vestibule side
    xf = p.hx0 - t
    b.block().cbox(xf - 0.55, xf, y0 - 1.0, y1 + 1.0, z1 + 0.9, z1 + 1.2, 0.02)
    b.block().cbox(xf - 0.7, xf, y0 - 1.1, y1 + 1.1, z1 + 1.2, z1 + 1.36, 0.02)
    for y in (y0 - 0.85, y1 + 0.85):
        b.block().cbox(xf - 0.45, xf, y - 0.13, y + 0.13, z1 + 0.25, z1 + 0.9, 0.02)
    b.use("granite_red").block().cbox(p.hx0 - t - 0.25, p.hx0 + 0.25, y0 - 0.3, y1 + 0.3, f - 0.3, f + 0.03, 0.01)
    lib.add("syssition_doorway", b.mesh(), coll)


# -- the two orders -------------------------------------------------------------------------
def column_points(p):
    """(x, y, along) of every column: the long sides first, then the ends without corners."""
    pts = [(x, y, "x") for y in (p.cy0, p.cy1) for x in p.xs]
    pts += [(x, y, "y") for x in (p.cx0, p.cx1) for y in p.ys[1:-1]]
    return pts


def colonnades(ctx, coll, p):
    S = p.S
    detail = ctx.detail
    lc, le = S.lower_column, S.lower_entablature
    for k, (x, y, along) in enumerate(column_points(p)):
        mesh = orders.column_variant_mesh(lc, "ionic", detail, k % 7)
        rot = (0.0, 0.0, (math.pi / 2 if along == "y" else 0.0) + (math.pi if k % 2 else 0.0))
        lib.add(f"syssition_column_{k:02d}", mesh, coll, loc=(x, y, p.f), rot=rot)
    entablatures(coll, p, le, lc.upper_diameter * 1.05, p.f + lc.height, detail, "lower")


def entablatures(coll, p, spec, w, z, detail, tag):
    along_x = orders.entablature_mesh(p.cx1 - p.cx0 + w, spec, width=w, style="ionic", detail=detail)
    along_y = orders.entablature_mesh(p.cy1 - p.cy0 - w, spec, width=w, style="ionic", detail=detail)
    for y in (p.cy0, p.cy1):
        lib.add(f"syssition_{tag}_entablature_x{y > p.yc:d}", along_x, coll, loc=(p.cx0 - w / 2, y, z),
                rot=(0.0, 0.0, -math.pi / 2))
    for x in (p.cx0, p.cx1):
        lib.add(f"syssition_{tag}_entablature_y{x > p.cx0:d}", along_y, coll, loc=(x, p.cy0 + w / 2, z))


def clerestory(ctx, coll, p):
    """The upper order, one quarter smaller, with a window between each pair of columns."""
    S = p.S
    detail = ctx.detail
    uc, ue = S.upper_column, S.upper_entablature
    for k, (x, y, along) in enumerate(column_points(p)):
        mesh = orders.column_variant_mesh(uc, "ionic", detail, (k + 3) % 7)
        rot = (0.0, 0.0, (math.pi / 2 if along == "y" else 0.0) + (math.pi if k % 2 else 0.0))
        lib.add(f"syssition_upper_column_{k:02d}", mesh, coll, loc=(x, y, p.z_ub), rot=rot)
    entablatures(coll, p, ue, uc.upper_diameter * 1.05, p.z_ub + uc.height, detail, "upper")

    # screens between the upper columns: a parapet, two piers and the open window
    win = S.window
    th = 0.42
    z0, z1 = p.z_ub, p.z_ub + uc.height
    zs = z0 + win.sill
    b = Builder("syssition_clerestory", seed=64).use("stucco_white")
    r = uc.lower_diameter * 0.36
    for y in (p.cy0, p.cy1):
        for xa, xb in zip(p.xs, p.xs[1:]):
            screen(b, "x", xa + r, xb - r, y - th / 2, y + th / 2, z0, zs, z1, win.width)
    for x in (p.cx0, p.cx1):
        for ya, yb in zip(p.ys, p.ys[1:]):
            screen(b, "y", ya + r, yb - r, x - th / 2, x + th / 2, z0, zs, z1, win.width)
    lib.add("syssition_clerestory", b.mesh(), coll)


def screen(b, along, a0, a1, c0, c1, z0, zs, z1, width):
    m = (a0 + a1) / 2
    w0, w1 = m - width / 2, m + width / 2
    b.plain()
    wall(b, along, a0, a1, c0, c1, z0, z1, [(w0, w1, zs, z1 - 0.02)])
    # a marble sill under the window
    b.use(MARBLE).block()
    if along == "x":
        b.cbox(w0 - 0.1, w1 + 0.1, c0 - 0.07, c1 + 0.07, zs - 0.12, zs, 0.012)
    else:
        b.cbox(c0 - 0.07, c1 + 0.07, w0 - 0.1, w1 + 0.1, zs - 0.12, zs, 0.012)
    b.use("stucco_white")


# -- ceilings, terrace and roof ------------------------------------------------------------
def ceilings(ctx, coll, p, rng):
    S = p.S
    f, t = p.f, S.wall
    detail = ctx.detail
    z_lt = p.z_lt
    b = Builder("syssition_ceilings", seed=65)

    # the ambulatory: cedar joists from the colonnade to the walls, boards, a stone terrace
    b.use("cedar")
    zb = z_lt - 0.55
    for x0, x1, y0, y1 in ((p.hx0, p.hx1, p.hy0, p.cy0), (p.hx0, p.hx1, p.cy1, p.hy1),
                           (p.hx0, p.cx0, p.cy0, p.cy1), (p.cx1, p.hx1, p.cy0, p.cy1)):
        b.block().box(x0, x1, y0, y1, zb - 0.12, zb)
    for x in p.xs:
        for y0, y1 in ((p.hy0, p.cy0), (p.cy1, p.hy1)):
            b.block().box(x - 0.17, x + 0.17, y0, y1, zb - 0.42, zb - 0.12)
            if x > p.cx0:                  # a lighter joist between the main ones
                b.block().box(x - 1.8 - 0.11, x - 1.8 + 0.11, y0, y1, zb - 0.3, zb - 0.12)
    for y in p.ys:
        for x0, x1 in ((p.hx0, p.cx0), (p.cx1, p.hx1)):
            b.block().box(x0, x1, y - 0.17, y + 0.17, zb - 0.42, zb - 0.12)
    b.use("paving_limestone")
    for x0, x1, y0, y1 in ((p.hx0, p.hx1, p.hy0, p.cy0 - 0.3), (p.hx0, p.hx1, p.cy1 + 0.3, p.hy1),
                           (p.hx0, p.cx0 - 0.3, p.cy0, p.cy1), (p.cx1 + 0.3, p.hx1, p.cy0, p.cy1)):
        b.block().box(x0, x1, y0, y1, zb, z_lt - 0.02)

    # the nave: great beams across on every column line, smaller ones along, boards over
    uc, ue = S.upper_column, S.upper_entablature
    zt = p.z_ut
    b.use("cedar")
    b.block().box(p.cx0, p.cx1, p.cy0, p.cy1, zt + 0.72, zt + 0.92)
    for x in p.xs:
        b.block().box(x - 0.28, x + 0.28, p.cy0, p.cy1, zt - 0.15, zt + 0.72)
    span = p.cy1 - p.cy0
    n = 6
    yl = [p.cy0 + span * j / n for j in range(1, n)]
    for xa, xb in zip(p.xs, p.xs[1:]):
        for y in yl:
            b.block().box(xa + 0.28, xb - 0.28, y - 0.14, y + 0.14, zt + 0.3, zt + 0.72)
        if detail:
            # stepped linings in each coffer
            edges = [p.cy0 + 0.35] + yl + [p.cy1 - 0.35]
            for ya, yb in zip(edges, edges[1:]):
                x0, x1 = xa + 0.28, xb - 0.28
                y0, y1 = ya + (0.14 if ya > p.cy0 + 0.4 else 0.0), yb - (0.14 if yb < p.cy1 - 0.4 else 0.0)
                for inset, depth in ((0.0, 0.22), (0.12, 0.12)):
                    for bx0, bx1, by0, by1 in ((x0 + inset, x1 - inset, y0 + inset, y0 + inset + 0.1),
                                               (x0 + inset, x1 - inset, y1 - inset - 0.1, y1 - inset),
                                               (x0 + inset, x0 + inset + 0.1, y0 + inset, y1 - inset),
                                               (x1 - inset - 0.1, x1 - inset, y0 + inset, y1 - inset)):
                        b.block().box(bx0, bx1, by0, by1, zt + 0.72 - depth, zt + 0.72)
    lib.add("syssition_ceilings", b.mesh(), coll)

    # the roof over the nave: a low gable along the hall, tympana at both ends
    r = Builder("syssition_roof", seed=66)
    pitch = 15.0
    x0, x1 = p.cx0 - 1.1, p.cx1 + 1.1
    y0, y1 = p.cy0 - 1.25, p.cy1 + 1.25
    eave = zt + 0.95
    ym = (y0 + y1) / 2
    ridge = eave + (ym - y0) * math.tan(math.radians(pitch))
    r.use("terracotta").block().prism([(y0, eave), (ym, ridge), (y1, eave), (y1, eave - 0.32),
                                       (ym, ridge - 0.32), (y0, eave - 0.32)], "x", x0, x1)
    r.use(ASHLAR).plain()
    for xa, xb in ((p.cx0 - 0.5, p.cx0 + 0.2), (p.cx1 - 0.2, p.cx1 + 0.5)):
        r.prism([(p.cy0 - 0.4, zt), (p.cy1 + 0.4, zt), (p.cy1 + 0.4, eave - 0.3), (ym, ridge - 0.36),
                 (p.cy0 - 0.4, eave - 0.3)], "x", xa, xb)
    # the eaves: a plain stone cornice on the long sides, so the roof edge has a shadow line
    r.use(MARBLE)
    for y, s in ((p.cy0 - 0.4, -1), (p.cy1 + 0.4, 1)):
        ya, yb = sorted((y, y + s * 0.75))
        r.block().cbox(x0 + 0.2, x1 - 0.2, ya, yb, zt + 0.05, eave - 0.3, 0.02)
    lib.add("syssition_roof", r.mesh(), coll)


# -- floors ---------------------------------------------------------------------------------
def floors(ctx, coll, p, rng, detail):
    S = p.S
    f = p.f
    plat = S.platform
    door = S.door
    yc = p.yc
    b = Builder("syssition_floor", seed=67).use("paving_marble")
    inner = (p.hx0 + plat.depth, p.hx1 - plat.depth, p.hy0 + plat.depth, p.hy1 - plat.depth)
    pave(b, *inner, lambda x, y: f, rng, row=(1.6, 2.2) if detail else (3.0, 3.6),
         length=(1.8, 2.6) if detail else (3.2, 4.2), joint=0.004, bevel=0.006 if detail else 0.0,
         wear=0.0012 if detail else 0.0, depth=0.3, crack=0.03, repair=0.0)
    # the door strip across the couch platform, level with the floor
    pave(b, p.hx0, inner[0], yc - door.width / 2 - 0.62, yc + door.width / 2 + 0.62, lambda x, y: f, rng,
         row=(1.5, 2.0), length=(0.8, 1.0), joint=0.004, bevel=0.006 if detail else 0.0, wear=0.0, depth=0.3,
         crack=0.0, repair=0.0)
    # vestibule
    v = S.vestibule
    pave(b, p.vx0, p.vx1, yc - v.width / 2, yc + v.width / 2, lambda x, y: f, rng, row=(1.4, 2.0),
         length=(1.6, 2.4), joint=0.004, bevel=0.006 if detail else 0.0, wear=0.0015 if detail else 0.0,
         depth=0.3, crack=0.05, repair=0.0)
    lib.add("syssition_floor", b.mesh(), coll)

    # the couch platform round the walls, with a moulded marble edge
    c = Builder("syssition_platform", seed=68).use(MARBLE)
    h, dp = plat.height, plat.depth
    gap = (yc - door.width / 2 - 0.62, yc + door.width / 2 + 0.62)
    runs = [(p.hx0, p.hx1, p.hy0, p.hy0 + dp), (p.hx0, p.hx1, p.hy1 - dp, p.hy1),
            (p.hx1 - dp, p.hx1, p.hy0 + dp, p.hy1 - dp),
            (p.hx0, p.hx0 + dp, p.hy0 + dp, gap[0]), (p.hx0, p.hx0 + dp, gap[1], p.hy1 - dp)]
    for x0, x1, y0, y1 in runs:
        along = "x" if x1 - x0 > y1 - y0 else "y"
        a0, a1 = (x0, x1) if along == "x" else (y0, y1)
        a = a0
        while a < a1 - 1e-3:
            ab = min(a1, a + rng.uniform(1.6, 2.4))
            if a1 - ab < 0.6:
                ab = a1
            if along == "x":
                c.block().cbox(a + 0.002, ab - 0.002, y0, y1, f - 0.1, f + h, 0.012)
            else:
                c.block().cbox(x0, x1, a + 0.002, ab - 0.002, f - 0.1, f + h, 0.012)
            a = ab
    lib.add("syssition_platform", c.mesh(), coll)


# -- light helpers (belong in look/light.py; kept here so the lead's files stay untouched) --
def portals(coll, p):
    """Cycles light portals in the openings, so the sky light inside converges quickly.
    Only built when the camera stands inside the hall."""
    S = p.S
    uc = S.upper_column
    win = S.window
    zc = p.z_ub + (win.sill + uc.height) / 2
    hgt = uc.height - win.sill

    def portal(name, loc, rot, width, height):
        light = bpy.data.lights.new(name, 'AREA')
        light.shape = 'RECTANGLE'
        light.size = width
        light.size_y = height
        light.cycles.is_portal = True
        lib.add(name, light, coll, loc=loc, rot=rot)

    half = math.pi / 2
    k = 0
    for y, s in ((p.cy0, 1), (p.cy1, -1)):
        for xa, xb in zip(p.xs, p.xs[1:]):
            # an area light shines along its local -Z: turn it to face into the nave
            portal(f"syssition_portal_{k:02d}", ((xa + xb) / 2, y, zc), (s * half, 0.0, 0.0), win.width, hgt)
            k += 1
    for x, s in ((p.cx0, -1), (p.cx1, 1)):
        for ya, yb in zip(p.ys, p.ys[1:]):
            portal(f"syssition_portal_{k:02d}", (x, (ya + yb) / 2, zc), (0.0, s * half, 0.0), hgt, win.width)
            k += 1


def air(ctx, coll, p):
    """Thin, uneven air inside the hall so the shafts from the high windows show: the same
    recipe as look/light.haze for the great hall, bounded by this room."""
    shot = ctx.shot
    density = shot.syssition_air
    top = p.z_ut + 0.9
    mesh = lib.Boxes().add(p.hx0 + 0.05, p.hx1 - 0.05, p.hy0 + 0.05, p.hy1 - 0.05, p.f + 0.01, top).mesh("syssition_air")
    material = bpy.data.materials.new("syssition_air")
    try:
        material.use_nodes = True
    except Exception:
        pass
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    scatter = nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Anisotropy"].default_value = shot.get("haze_anisotropy", 0.6)
    scatter.inputs["Color"].default_value = (*shot.get("haze_colour", (0.93, 0.90, 0.85)), 1.0)
    coords = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = shot.get("haze_scale", 0.11)
    noise.inputs["Detail"].default_value = 3.0
    noise.inputs["Roughness"].default_value = 0.55
    links.new(coords.outputs["Object"], noise.inputs["Vector"])
    spread = nodes.new("ShaderNodeMapRange")
    variation = shot.get("haze_variation", 0.35)
    spread.inputs["From Min"].default_value = 0.3
    spread.inputs["From Max"].default_value = 0.7
    spread.inputs["To Min"].default_value = 1.0 - variation
    spread.inputs["To Max"].default_value = 1.0 + variation
    links.new(noise.outputs["Fac"], spread.inputs["Value"])
    split = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coords.outputs["Object"], split.inputs[0])
    fall = nodes.new("ShaderNodeMapRange")
    fall.inputs["From Min"].default_value = p.f
    fall.inputs["From Max"].default_value = top
    fall.inputs["To Min"].default_value = density
    fall.inputs["To Max"].default_value = density * (1.0 - shot.get("haze_falloff", 0.25))
    links.new(split.outputs["Z"], fall.inputs["Value"])
    product = nodes.new("ShaderNodeMath")
    product.operation = 'MULTIPLY'
    links.new(spread.outputs["Result"], product.inputs[0])
    links.new(fall.outputs["Result"], product.inputs[1])
    links.new(product.outputs[0], scatter.inputs["Density"])
    links.new(scatter.outputs[0], output.inputs["Volume"])
    mesh.materials.append(material)
    obj = lib.add("syssition_air", mesh, coll)
    obj.display_type = 'WIRE'
    return obj
