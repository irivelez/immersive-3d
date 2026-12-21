"""The way in: the colonnaded walk, the forecourt, the podium steps and the porch.

Owner: the approach session. Everything is at true size in the hall frame (metres, Z up,
+Y towards the hall, the low morning sun on the visitor's left, -X).

Evidence, analogy and invention:
  * Porch: a hexastyle front of the hall's colossal Ionic order, eustyle spacing with a
    wider middle intercolumniation (Vitruvius 3.3.6, after Hermogenes, c. 200 BCE;
    analogy). The 8.4 m middle bay clears the 6.2 m door; central bays of that size stood
    at the Artemision of Ephesus (analogy). One return column a side and antae on the
    wall: invention. Pediment height one ninth of the cornice (Vitruvius 3.5.12; analogy).
    Cedar coffered ceiling: invention after the timber ceilings of large Greek porches.
  * Podium and steps: 16 risers of 0.15 m on 0.42 m treads (dimensions.json, our design),
    marble blocks with a small nosing; red granite plinths flank the flight (Aswan granite
    in Ptolemaic Alexandria; analogy). The plinths are left bare: no CC0 sphinx scan yet.
  * Forecourt: invention. A colonnaded court before a temple front, as in Hellenistic
    sanctuaries (Magnesia, Pergamon; analogy). The sun-side colonnade is open on both
    faces, as the Middle Stoa of the Athenian Agora was (c. 180 BCE; analogy), so the low
    sun reaches the court. Altar with bolsters (Hellenistic altars; analogy).
  * Walk: Strabo's peripatos (17.1.8) is attested; its form is ours. The sun-side stoa is
    a double colonnade (Middle Stoa again) because a solid wall there would put the whole
    walk in shade at a 14 degree sun; the far stoa has a back wall with doors and a bench.
  * The world beyond: invention, simple masses so no horizon is empty.
"""
import math
import random

from .. import lib
from ..config import D, stations
from ..kit import approach_door, orders
from ..kit.approach_kit import Builder, ashlar, pave

MARBLE = "marble_white"
ASHLAR = "limestone_ashlar"
ROUGH = "limestone_rough"
PAVING = "paving_limestone"
GRANITE = "granite_red"
MORTAR = "sand"              # lime and sand pointing in the paving joints (no mortar material yet)

# Section of the raking cornice, (back from the sima's face, up from the soffit) in metres:
# bed moulding (ovolo), corona with its drip, fillet and a cyma recta sima. Invention after
# Hellenistic Ionic cornices (Priene, Magnesia; analogy).
# The corona's arrises and the sima's lip carry 15 mm chamfers, so they catch a line of light.
RAKING = [(1.55, 0.0), (0.77, 0.0), (0.70, 0.05), (0.61, 0.14), (0.55, 0.22), (0.51, 0.25), (0.165, 0.25),
          (0.15, 0.265), (0.15, 0.605), (0.164, 0.625), (0.21, 0.64), (0.21, 0.68), (0.19, 0.74), (0.13, 0.86),
          (0.07, 0.98), (0.02, 1.06), (0.0, 1.12), (0.0, 1.135), (0.015, 1.15), (1.55, 1.15)]


def build(ctx):
    at = stations()
    coll = lib.collection("approach")
    porch(ctx, coll, at)
    if "hall" in (getattr(ctx, "groups", None) or ()):
        approach_door.build(ctx, coll)          # the leaves and the sill hang in the shell's doorway
    podium(ctx, coll, at)
    forecourt(ctx, coll, at)
    walk(ctx, coll, at)
    beyond(ctx, coll, at)
    palms(ctx, coll, at)


# -- shared layout ------------------------------------------------------------------------
def front_half():
    """Half the width of the hall front (outer wall faces)."""
    hall = D.hall
    return hall.nave_width / 2 + hall.aisle_width + hall.wall_thickness


def porch_axes():
    """x of the front columns: equal side bays, one wider bay on the axis."""
    p = D.approach.porch
    n = D.approach.porch_columns
    side = (2 * p.corner_axis - p.middle_bay) / (n - 2)
    xs = [p.middle_bay / 2 + k * side for k in range(n // 2)]
    return sorted([-x for x in xs] + xs)


def reach(mesh, spec, width):
    """(half width across the run, height) of an entablature mesh from the orders kit, so
    the pediment and the roofs sit on whatever cornice that kit draws. Falls back to the
    spec when the mesh is empty."""
    xs = [abs(v.co.x) for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    if not xs:
        return width / 2 + 0.45, spec.architrave + spec.frieze + spec.cornice
    return max(xs), max(zs)


def mitred(mesh, name, cuts):
    """A copy of an orders-kit mesh cut by vertical planes [(point, normal)] in the mesh's own
    frame, dropping what lies on the normal's side and closing the cut, for mitred corners.
    The kit's mesh is shared and cached, so it is never cut itself."""
    import bmesh
    from mathutils import Vector
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for co, no in cuts:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-6, plane_co=Vector(co),
                                     plane_no=Vector(no).normalized(), clear_outer=True)
        edges = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge) and e.is_boundary]
        if edges:
            filled = bmesh.ops.holes_fill(bm, edges=edges, sides=0)
            for f in filled["faces"]:
                f.smooth = False
            for e in edges:                            # no smoothing across the mitre
                e.smooth = False
    out = mesh.copy()
    out.name = name
    bm.to_mesh(out)
    bm.free()
    try:
        out.set_sharp_from_angle(angle=math.radians(30.0))   # as the kit shades its entablatures
    except Exception as error:
        print(f"[approach] sharp edges not set on {name}: {error}")
    return out


def porch_edge(at):
    """y of the front edge of the porch floor (the top riser)."""
    ap = D.approach
    return at.steps_foot + round(ap.podium_height / ap.step_rise) * ap.step_tread


def base_profile(z, p):
    """An Attic base moulding for a pedestal, `p` its projection: plinth, torus, scotia, fillet."""
    k = p / 0.3
    return [(0.30 * k, z), (0.30 * k, z + 0.22), (0.26 * k, z + 0.24), (0.29 * k, z + 0.28), (0.30 * k, z + 0.33),
            (0.29 * k, z + 0.38), (0.26 * k, z + 0.42), (0.15 * k, z + 0.44), (0.09 * k, z + 0.50),
            (0.07 * k, z + 0.57), (0.06 * k, z + 0.61), (0.02 * k, z + 0.63), (0.0, z + 0.74)]


def crown_profile(z, p):
    """A crowning moulding, `p` its projection: cyma reversa, corona, cyma recta."""
    k = p / 0.33
    return [(0.0, z), (0.02 * k, z + 0.02), (0.05 * k, z + 0.06), (0.09 * k, z + 0.11), (0.14 * k, z + 0.14),
            (0.18 * k, z + 0.16), (0.20 * k, z + 0.19), (0.20 * k, z + 0.36), (0.22 * k, z + 0.37),
            (0.24 * k, z + 0.38), (0.27 * k, z + 0.41), (0.31 * k, z + 0.46), (0.33 * k, z + 0.52),
            (0.33 * k, z + 0.60)]


def run(b, x0, x1, y0, y1, z0, z1, rng, along="y", length=(1.6, 2.6), bevel=0.01, joint=0.006):
    """A course of long dressed blocks (kerbs, steps, stylobates) along one axis."""
    lo, hi = (y0, y1) if along == "y" else (x0, x1)
    g = joint / 2
    a = lo
    first = True
    while a < hi - 1e-3:
        span = rng.uniform(*length) * (rng.uniform(0.3, 1.0) if first else 1.0)
        first = False
        ab = min(hi, a + span)
        if hi - ab < length[0] * 0.5:
            ab = hi
        dz = rng.uniform(-0.003, 0.002)
        if along == "y":
            b.block().cbox(x0, x1, a + g, ab - g, z0, z1 + dz, bevel)
        else:
            b.block().cbox(a + g, ab - g, y0, y1, z0, z1 + dz, bevel)
        a = ab
    return b


def kerbs(b, lip, width, y0, y1, top, bottom, rng, detail):
    """The drain's sides: a line of long dressed kerb stones on each side of the channel, so
    its edge and the shadow it casts run straight, broken only at the kerbs' own joints.
    Each stone has one arris to the channel, worn round, and the others barely broken. The
    joints are pointed with mortar that follows the stones' profile 3 mm in, so they show
    as a fine line and no light gets through them into the channel."""
    def profile(r, zt, inset=0.0):
        if not detail:
            return [(0.0, bottom), (0.0, zt), (width, zt), (width, bottom)]
        k = r - inset
        return [(inset, bottom), (inset, zt - r), (r - 0.707 * k, zt - r + 0.707 * k), (r, zt - inset),
                (width - 0.004, zt - inset), (width - inset, zt - 0.004 - inset), (width - inset, bottom)]

    j = 0.002 if detail else 0.0
    for s in (-1, 1):
        stones = []
        y = y0
        while y < y1 - 1e-3:
            yb = min(y1, y + rng.uniform(1.4, 2.4) * (rng.uniform(0.4, 1.0) if not stones else 1.0))
            if y1 - yb < 0.7:
                yb = y1
            stones.append((y, yb, rng.uniform(0.010, 0.016), top + rng.uniform(-0.0012, 0.0008) if detail else top))
            y = yb
        for i, (ya, yb, r, zt) in enumerate(stones):
            b.use(ASHLAR).block().prism([(s * (lip + u), v) for u, v in profile(r, zt)], "y", ya + j, yb - j)
            if detail and i + 1 < len(stones):
                rr, zz = max(r, stones[i + 1][2]), min(zt, stones[i + 1][3])
                b.use(MORTAR).block().prism([(s * (lip + u), v) for u, v in profile(rr, zz, 0.003)], "y",
                                            yb - j - 0.0005, yb + j + 0.0005)
    return b

def gable(b, x0, x1, y0, y1, eave, pitch, thick=0.3, lip=None):
    """A gabled roof slab running along Y between x0 and x1 (ridge in the middle). With `lip`,
    the slab is only as thick as a tile for that depth in from each eave, so the eave shows
    the edge of the tiles and a shadow line over the cornice, not the slab."""
    xm = (x0 + x1) / 2
    t = math.tan(math.radians(pitch))
    ridge = eave + abs(xm - x0) * t
    if lip is None:
        outline = [(x0, eave), (xm, ridge), (x1, eave), (x1, eave - thick), (xm, ridge - thick), (x0, eave - thick)]
    else:
        d, e, zl = math.copysign(lip, xm - x0), 0.06, eave + lip * t
        outline = [(x0, eave), (xm, ridge), (x1, eave), (x1, eave - e), (x1 - d, zl - e), (x1 - d, zl - thick),
                   (xm, ridge - thick), (x0 + d, zl - thick), (x0 + d, zl - e), (x0, eave - e)]
    b.block().prism(outline, "y", y0, y1)
    return ridge


def tiles(b, x0, x1, y0, y1, eave, pitch, step=0.62, r=0.075):
    """Pan-and-cover tiling on a gable from `gable`: a row of cover tiles down each slope over
    every joint between the pans, in step with the antefixes, and a ridge of cover tiles."""
    xm = (x0 + x1) / 2
    t = math.tan(math.radians(pitch))
    ridge = eave + abs(xm - x0) * t
    y = y0 + step / 2
    while y < y1:
        for xe in (x0, x1):
            # the foot of each row starts inside its antefix, the head inside the ridge
            xs = xe + math.copysign(0.06, xm - xe)
            rod(b, (xs, y, eave + 0.06 * t), (xm, y, ridge), r, 6)
        y += step
    b.block().lathe([(0.001, y0), (1.5 * r, y0), (1.5 * r, y1), (0.001, y1)], 8, centre=(xm, 0.0, ridge),
                    axis="y", smooth=False)
    return b


def gable_end(b, x0, x1, y0, y1, eave, pitch):
    """The triangular end wall under a gable."""
    xm = (x0 + x1) / 2
    ridge = eave + abs(xm - x0) * math.tan(math.radians(pitch))
    b.plain().prism([(x0, eave - 0.05), (x1, eave - 0.05), (xm, ridge - 0.1)], "y", y0, y1)


def antefixes(b, x, y0, y1, z, step=0.62, height=0.38, width=0.26):
    """A row of upright terracotta antefixes along an eave (seen against the sky), one at the
    foot of each row of cover tiles: a palmette's rounded fan on a short base."""
    fan = [(0.5, 0.45), (0.47, 0.62), (0.38, 0.78), (0.22, 0.93), (0.0, 1.0)]
    half = [(0.5, 0.0)] + fan
    shape = half + [(-u, v) for u, v in reversed(fan[:-1])] + [(-0.5, 0.0)]
    y = y0 + step / 2
    while y < y1:
        b.block().prism([(y + u * width, z + v * height) for u, v in shape], "x", x - 0.03, x + 0.03)
        y += step


# -- the porch ----------------------------------------------------------------------------
def porch(ctx, coll, at):
    hall, p = D.hall, D.approach.porch
    col, ent = hall.column, hall.entablature
    detail = ctx.detail
    y0 = at.porch_front
    wall = -hall.wall_thickness
    corner = p.corner_axis
    top = col.height
    rng = random.Random(ctx.seed * 3 + 1)

    column = orders.column_mesh(col, "ionic", detail)
    for k, x in enumerate(porch_axes()):
        # the two front corners carry Greek angle capitals (ax-orders, #34)
        mesh = orders.corner_column_mesh(col, detail, 1 if x > 0 else -1) if abs(abs(x) - corner) < 0.01 else column
        lib.add(f"porch_column_{k}", mesh, coll, loc=(x, y0, 0.0))
    returns = []
    y = y0 + p.return_bay
    while y < wall - 3.0:
        returns.append(y)
        y += p.return_bay
    for s, tag in ((-1, "L"), (1, "R")):
        for i, y in enumerate(returns):
            # their entablature runs along Y, so their volutes face out to the flank
            lib.add(f"porch_return_{tag}{i}", column, coll, loc=(s * corner, y, 0.0), rot=(0.0, 0.0, math.pi / 2))

    # front and side entablatures meet in mitred corners: each run is drawn past the corner
    # to the outer edge of the cornice and cut on the diagonal through the corner axis, so
    # every moulding of the orders kit turns the corner
    w = col.upper_diameter * 1.05
    probe = orders.entablature_mesh(4.0, ent, width=w, detail=detail)
    r, _ = reach(probe, ent, w)                  # half depth of the entablature at the cornice
    front = orders.entablature_mesh(2 * (corner + r), ent, width=w, detail=detail)
    front = mitred(front, "porch_entablature_front", [((0.0, 2 * corner + r, 0.0), (-1.0, 1.0, 0.0)),
                                                      ((0.0, r, 0.0), (-1.0, -1.0, 0.0))])
    lib.add("porch_entablature_front", front, coll, loc=(-corner - r, y0, top), rot=(0.0, 0.0, -math.pi / 2))
    side = orders.entablature_mesh(wall - (y0 - r), ent, width=w, detail=detail)
    for s, tag in ((-1, "L"), (1, "R")):
        cut = mitred(side, f"porch_entablature_{tag}", [((0.0, r, 0.0), (-s * 1.0, -1.0, 0.0))])
        lib.add(f"porch_entablature_{tag}", cut, coll, loc=(s * corner, y0 - r, top))

    # antae: pilasters on the wall face that receive the side entablatures
    b = Builder("porch_antae", seed=11).use(MARBLE)
    for s in (-1, 1):
        x = s * corner
        b.block().cbox(x - 1.25, x + 1.25, wall - 1.35, wall, 0.0, col.base_height, 0.03)
        b.block().cbox(x - 1.0, x + 1.0, wall - 1.05, wall, col.base_height, top - col.capital_height, 0.02)
        b.block().cbox(x - 1.18, x + 1.18, wall - 1.25, wall, top - col.capital_height, top, 0.03)
    lib.add("porch_antae", b.mesh(), coll)

    # pediment: tympanum, raking cornices with their sima, acroterion bases
    cornice, ent_h = reach(front, ent, w)
    half = corner + cornice                      # end of the horizontal cornice
    rise = 2 * half * p.pediment_ratio
    slope = rise / half
    zb = top + ent_h
    yf = y0 - cornice - 0.15                     # front of the raking sima; its corona aligns with the cornice
    face = y0 - w / 2 + 0.3                      # tympanum, set back behind the frieze
    t = 1.15                                     # raking cornice, vertical depth
    ped = Builder("porch_pediment", seed=12).use(MARBLE)
    apex = zb + rise - 0.2 * slope
    if detail:
        # the tympanum laid in courses of marble blocks with fine joints: their size tells
        # the eye how big the pediment is
        ped.block().prism([(-half + 0.2, zb), (half - 0.2, zb), (0.0, apex)], "y", face + 0.03, wall)
        tympanum(ped, half - 0.2, zb, apex, slope, face, random.Random(ctx.seed * 7 + 3))
    else:
        ped.block().prism([(-half + 0.2, zb), (half - 0.2, zb), (0.0, apex)], "y", face, wall)

    def under(x):  # underside of the raking cornice
        return zb + (half - abs(x)) * slope

    # the raking cornices: a moulded section (bed moulding, corona with its drip, cyma
    # recta sima) swept up the slope; the two meet in a vertical joint on the axis
    section = RAKING if detail else [(1.55, 0.0), (0.0, 0.0), (0.0, t), (1.55, t)]
    for s in (-1, 1):
        xe = s * (half + 0.12)
        ped.block().bridge([(xe, yf + dy, under(xe) + dz) for dy, dz in section],
                           [(0.0, yf + dy, zb + rise + dz) for dy, dz in section])
    crest = zb + rise + t
    ped.block().cbox(-1.15, 1.15, yf + 0.25, yf + 2.4, crest - 0.3, crest + 0.75, 0.03)
    for s in (-1, 1):
        x = s * (half - 1.0)
        z = under(x) + t
        ped.block().cbox(x - 0.95, x + 0.95, yf + 0.25, yf + 2.2, z - 0.4, z + 0.55, 0.03)
    if detail:
        acroteria(ped, yf + 0.9, crest + 0.75, [(0.0, 1.0), (-(half - 1.0), 0.72), (half - 1.0, 0.72)],
                  [under(-(half - 1.0)) + t + 0.55, under(half - 1.0) + t + 0.55])
    # side eaves close the gap between the side cornices and the roof
    for s in (-1, 1):
        ped.block().box(s * (corner - 0.3), s * (half + 0.12), yf + 1.2, wall, zb, under(half) + t)
    lib.add("porch_pediment", ped.mesh(), coll)

    roof = Builder("porch_roof", seed=13).use("terracotta")
    lift = 0.02
    roof.block().prism([(-half - 0.12, under(half + 0.12) + t + lift), (0.0, zb + rise + t + lift),
                        (half + 0.12, under(half + 0.12) + t + lift), (half + 0.12, under(half + 0.12) + t - 0.4),
                        (0.0, zb + rise + t - 0.4), (-half - 0.12, under(half + 0.12) + t - 0.4)],
                       "y", yf + 1.0, wall)
    lib.add("porch_roof", roof.mesh(), coll)

    # coffered cedar ceiling on the architraves
    xi = corner - w / 2
    ya = y0 + w / 2
    z0 = top + ent.architrave
    z1 = z0 + ent.frieze
    z2 = z1 + 0.75
    ceil = Builder("porch_ceiling", seed=14).use("cedar")
    ceil.block().box(-xi, xi, ya, wall, z2, z2 + 0.25)
    nb = max(2, round(2 * xi / 2.7))
    xs = [-xi + i * 2 * xi / nb for i in range(nb + 1)]
    for x in xs:
        ceil.block().box(x - 0.36, x + 0.36, ya, wall, z0 + 0.02, z2)
    nc = max(2, round((wall - ya) / 2.7))
    ysb = [ya + j * (wall - ya) / nc for j in range(nc + 1)]
    for y in ysb:
        ceil.block().box(-xi, xi, y - 0.3, y + 0.3, z1 - 0.3, z2)
    if detail:
        # two stepped linings in every coffer
        for xa, xb in zip(xs, xs[1:]):
            for ya_, yb_ in zip(ysb, ysb[1:]):
                for inset, depth in ((0.36, 0.28), (0.62, 0.5)):
                    x0, x1, y0_, y1_ = xa + inset, xb - inset, ya_ + inset - 0.06, yb_ - inset + 0.06
                    for bx0, bx1, by0, by1 in ((x0, x1, y0_, y0_ + 0.14), (x0, x1, y1_ - 0.14, y1_),
                                               (x0, x0 + 0.14, y0_, y1_), (x1 - 0.14, x1, y0_, y1_)):
                        ceil.block().box(bx0, bx1, by0, by1, z2 - depth + 0.25, z2)
    lib.add("porch_ceiling", ceil.mesh(), coll)

    # the porch floor: big slabs level with the hall floor
    floor = Builder("porch_floor", seed=15).use("paving_marble")
    pave(floor, -front_half(), front_half(), porch_edge(at) + 1.2, wall, lambda x, y: 0.0, rng,
         row=(1.4, 1.9), length=(1.8, 2.6), joint=0.006, bevel=0.007 if detail else 0.0,
         wear=0.0015 if detail else 0.0, depth=0.35, mortar=MORTAR if detail else None)
    lib.add("porch_floor", floor.mesh(), coll)


def tympanum(b, base, zb, apex, slope, face, rng, course=1.04, joint=0.006, deep=0.45):
    """Coursed blocks over a tympanum's face: vertical joints staggered course to course,
    each block cut to the raking slopes, so the end blocks are wedges and one holds the apex."""
    def clip(poly, keep):
        out = []
        for i, a in enumerate(poly):
            c = poly[(i + 1) % len(poly)]
            fa, fc = keep(a), keep(c)
            if fa >= 0:
                out.append(a)
            if (fa >= 0) != (fc >= 0):
                t = fa / (fa - fc)
                out.append((a[0] + t * (c[0] - a[0]), a[1] + t * (c[1] - a[1])))
        return out

    def right(p):
        return zb + (base - p[0]) * slope - p[1]

    def left(p):
        return zb + (base + p[0]) * slope - p[1]

    gj = joint / 2
    n = max(1, round((apex - zb) / course))
    levels = [zb + (apex - zb) * k / n for k in range(n + 1)]
    for z0, z1 in zip(levels, levels[1:]):
        reach = base - (z0 - zb) / slope
        x = -reach - rng.uniform(0.2, 1.2)
        while x < reach:
            xb = x + rng.uniform(1.3, 2.1)
            rect = [(x + gj, z0 + gj), (xb - gj, z0 + gj), (xb - gj, z1 - gj), (x + gj, z1 - gj)]
            poly = clip(clip(rect, right), left)
            if len(poly) >= 3:
                area = 0.5 * abs(sum(poly[i][0] * poly[i - 1][1] - poly[i - 1][0] * poly[i][1]
                                     for i in range(len(poly))))
                if area > 0.02:
                    b.block().prism(poly, "y", face, face + deep)
            x = xb


def acroteria(b, y, z_mid, places, z_sides):
    """Palmette acroteria: a fan of lobes on a pair of volute scrolls, cut from a slab. The
    corner ones are not copies of the central one: fewer, taller lobes, as lateral
    acroteria often differed from the central one (analogy)."""
    for k, ((x, scale), z) in enumerate(zip(places, [z_mid] + list(z_sides))):
        pts = []
        lobes = 9 if k == 0 else 7
        tall = 1.3 if k == 0 else 1.55
        steps = lobes * 8
        for i in range(steps + 1):
            a = math.pi * i / steps
            phase = (lobes * a / math.pi) % 1.0
            # separate leaves with deep notches between them, the middle ones longest
            leaf = 0.42 + 0.58 * math.sin(math.pi * phase) ** (0.55 if k == 0 else 0.8)
            r = 1.55 * scale * leaf * (0.8 + 0.2 * math.sin(a))
            pts.append((x + r * math.cos(a), z + 0.35 * scale + r * math.sin(a) * tall))
        pts.append((x - 0.75 * scale, z))
        pts.append((x + 0.75 * scale, z))
        pts = [pts[-1]] + pts[:-2] + [pts[-2]]
        b.block().prism(pts, "y", y - 0.16, y + 0.16)
        for s in (-1, 1):
            b.block().lathe([(0.001, -0.17), (0.34 * scale, -0.17), (0.34 * scale, 0.17), (0.001, 0.17)], 14,
                            centre=(x + s * 0.55 * scale, y, z + 0.3 * scale), axis="y", smooth=True)


# -- the podium, its steps and plinths -----------------------------------------------------
def podium(ctx, coll, at):
    ap = D.approach
    half = front_half()
    detail = ctx.detail
    risers = round(ap.podium_height / ap.step_rise)
    rise, tread = ap.step_rise, ap.step_tread
    edge = porch_edge(at)
    wall = -D.hall.wall_thickness
    g = at.ground
    rng = random.Random(ctx.seed * 7 + 3)
    nose = 0.025 if detail else 0.0
    c = 0.008 if detail else 0.0

    # j = 0 is the stylobate course at floor level, then 15 treads down to the court
    steps = Builder("porch_steps", seed=21).use(MARBLE)
    for j in range(risers):
        z = -j * rise
        yf = edge - j * tread
        yb = yf + (1.2 if j == 0 else tread)
        if detail:
            outline = [(yb, z), (yf - nose + c, z), (yf - nose, z - c), (yf - nose, z - 0.035),
                       (yf, z - 0.05), (yf, z - rise - 0.08), (yb, z - rise - 0.08)]
        else:
            outline = [(yb, z), (yf, z), (yf, z - rise - 0.08), (yb, z - rise - 0.08)]
        x = -half
        first = True
        while x < half - 1e-3:
            span = rng.uniform(0.5, 1.8) if first else rng.uniform(1.7, 2.7)
            first = False
            xb = min(half, x + span)
            if half - xb < 0.7:
                xb = half
            dz = rng.uniform(-0.003, 0.0015) if detail else 0.0
            shape = outline
            if detail:
                # feet wear the middle of the flight: its blocks sit a little lower and their
                # nosings are rounded off far more than those at the ends
                worn = (1.0 - min(1.0, abs(x + xb) / 2 / half)) ** 2 * rng.uniform(0.6, 1.0)
                dz -= 0.004 * worn
                if j == 0:
                    dz = max(dz, 0.0)        # the stylobate course carries the column plinths
                r = c + 0.02 * worn
                shape = [(yb, z), (yf - nose + r, z), (yf - nose + 0.3 * r, z - 0.3 * r), (yf - nose, z - r),
                         (yf - nose, z - 0.035), (yf, z - 0.05), (yf, z - rise - 0.08), (yb, z - rise - 0.08)]
            steps.block().prism([(u, v + dz) for u, v in shape], "x", x + 0.003, xb - 0.003)
            x = xb
    if detail:
        # grit swept into the inner corner of each tread: blown sand and dirt, thin in the
        # middle where feet pass and thicker towards the ends of the flight
        for j in range(1, risers):
            z = -j * rise
            yb = edge - j * tread + tread
            x = -half
            while x < half - 1e-3:
                xb = min(half, x + rng.uniform(0.6, 1.8))
                f = rng.uniform(0.3, 1.0) * (0.25 + 0.75 * (abs(x + xb) / 2 / half) ** 2)
                if f > 0.12:
                    steps.use("sand" if rng.random() < 0.45 else "earth").block()
                    steps.prism([(yb + 0.002, z - 0.009), (yb - 0.06 * f - 0.008, z - 0.009), (yb + 0.002, z + 0.035 * f)],
                                "x", x, xb)
                x = xb
        steps.use(MARBLE)
    lib.add("porch_steps", steps.mesh(), coll)

    body = Builder("podium", seed=22)
    for s in (-1, 1):
        xo = s * half
        body.use(ASHLAR).plain().box(s * (half - 2.0), xo, edge + 0.4, wall, g - 0.3, -0.35)
        body.use(MARBLE).block().cbox(xo - s * 0.3, xo + s * 0.18, edge + 0.4, wall, -0.45, 0.0, 0.02)
        body.use(ASHLAR).block().cbox(xo - s * 0.3, xo + s * 0.25, edge + 0.4, wall, g - 0.08, g + 0.55, 0.03)

    # the plinths that flank the flight
    pl = ap.plinth
    for s in (-1, 1):
        x0, x1 = sorted((s * half, s * (half + pl.width)))
        ya, yb = at.steps_foot - pl.front, edge + 0.6
        flush = (1, 0, 1, 1) if s < 0 else (0, 1, 1, 1)      # the side against the flight stays flush
        body.use(MARBLE).block().loft(x0, x1, ya, yb, base_profile(g - 0.08, 0.3), mask=flush)
        body.use(GRANITE)
        if detail:
            # two courses of big granite blocks with staggered joints and unequally worn arrises
            za, zm, zt = g + 0.66, (g + 0.66 + pl.top - 0.6) / 2 + rng.uniform(-0.15, 0.15), pl.top - 0.6
            for k, (z0, z1) in enumerate(((za, zm), (zm, zt))):
                xs = [x0, x0 + (x1 - x0) * (0.42 if k == 0 else 0.58), x1]
                y = ya
                first = True
                while y < yb - 1e-3:
                    y1 = min(yb, y + (rng.uniform(1.1, 2.0) if first and k == 1 else rng.uniform(2.0, 2.9)))
                    first = False
                    if yb - y1 < 1.0:
                        y1 = yb
                    for xa, xb in zip(xs, xs[1:]):
                        body.block().cbox(xa + 0.003, xb - 0.003, y + 0.003, y1 - 0.003, z0 + 0.003, z1 - 0.003,
                                          rng.uniform(0.015, 0.045))
                    y = y1
        else:
            body.block().cbox(x0, x1, ya, yb, g + 0.66, pl.top - 0.6, 0.03)
        body.use(MARBLE).block().loft(x0, x1, ya, yb, crown_profile(pl.top - 0.6, 0.33))
        body.block().cbox(x0 - 0.12, x1 + 0.12, ya - 0.12, yb + 0.12, pl.top, pl.top + 0.16, 0.02)
    lib.add("podium", body.mesh(), coll)


# -- the forecourt ------------------------------------------------------------------------
def forecourt(ctx, coll, at):
    ap = D.approach
    court = ap.court
    detail = ctx.detail
    g = at.ground
    half = ap.forecourt.width / 2                  # inner face of the enclosing wall
    y_n, y_s = at.forecourt_far, -D.hall.wall_thickness
    axis = half - court.stoa_depth                 # column axis of the court stoas
    col = court.column
    z_sty = g + court.stylobate
    sty_edge = axis - 1.1
    gutter = sty_edge - 0.5
    rng = random.Random(ctx.seed * 13 + 1)
    edge = porch_edge(at)
    pl = ap.plinth
    fh = front_half()
    bottom_riser = edge - (round(ap.podium_height / ap.step_rise) - 1) * ap.step_tread

    def height(x, y):
        return g - court.fall * abs(x)

    def hidden(xa, xb, ya, yb):
        if max(abs(xa), abs(xb)) < fh - 0.05 and min(ya, yb) > bottom_riser + 0.05:
            return True
        inner, outer_ = fh + 0.05, fh + pl.width + 0.1
        lo, hi = sorted((abs(xa), abs(xb)))
        same_side = xa * xb > 0
        return (same_side and lo > inner and hi < outer_ and min(ya, yb) > at.steps_foot - pl.front
                and max(ya, yb) < edge + 0.5)

    floor = Builder("forecourt_paving", seed=31).use(PAVING)
    pave(floor, -gutter, gutter, y_n + 0.6, y_s, height, rng, row=(0.8, 1.3), length=(1.0, 1.7), joint=0.009,
         bevel=0.009 if detail else 0.0, wear=0.006 if detail else 0.0, skip=hidden,
         mortar=MORTAR if detail else None)
    run(floor, -sty_edge, sty_edge, y_n, y_n + 0.6, g - 0.3, g + 0.025, rng, along="x", length=(2.0, 3.0))
    for s in (-1, 1):
        xa, xb = s * gutter, s * sty_edge
        run(floor, xa, xb, y_n + 0.6, y_s, g - 0.4, height(gutter, 0) - 0.05, rng, length=(1.2, 1.9))
    lib.add("forecourt_paving", floor.mesh(), coll)

    # the stoas round the court: the right one walled, the sun-side one open on both faces
    # true 3.6 m bays counted from the hall end, so the orders kit's triglyphs (one over
    # every column and one between, counted from the start of the run) fall on the
    # columns; the run starts at the hall and the odd end bay falls behind the S2 camera
    n = int((y_s - y_n) / court.bay)
    ys = [y_s - (k + 0.5) * court.bay for k in range(n)]
    doric = [orders.column_variant_mesh(col, "doric", detail, v) for v in range(1, 7)]
    w = col.upper_diameter * 1.1
    # the kit spaces its triglyphs evenly over a run, so the run over the columns is a whole
    # number of bays long and a short filler closes the odd end at the north wall
    run_ent = orders.entablature_mesh(n * court.bay, court.entablature, width=w, style="doric", detail=detail)
    rest = (y_s - y_n) - n * court.bay
    filler = (orders.entablature_mesh(rest, court.entablature, width=w, style="doric", detail=detail)
              if rest > 0.05 else None)
    for row, (tag, x) in enumerate((("L", -axis), ("R", axis), ("O", -half))):
        for k, y in enumerate(ys):
            lib.add(f"court_column_{tag}{k:02d}", doric[orders.variant_of(k, row) - 1], coll, loc=(x, y, z_sty))
        lib.add(f"court_entablature_{tag}", run_ent, coll, loc=(x, y_s, z_sty + col.height), rot=(0.0, 0.0, math.pi))
        if filler is not None:
            lib.add(f"court_entablature_{tag}_end", filler, coll, loc=(x, y_n, z_sty + col.height))

    e = court.entablature
    cornice, ent_h = reach(run_ent, e, w)
    eave = z_sty + col.height + ent_h
    st = Builder("forecourt_stoas", seed=32)
    for s in (-1, 1):
        st.use(ASHLAR)
        run(st, s * sty_edge, s * (sty_edge + 0.4), y_n, y_s, g - 0.3, g + 0.15, rng)
        run(st, s * (sty_edge + 0.4), s * (axis + 0.95), y_n, y_s, g - 0.3, z_sty, rng, length=(1.3, 2.0))
    st.use(PAVING)
    for xa, xb in ((axis + 0.95, half), (-half + 0.95, -axis - 0.95)):
        pave(st, xa, xb, y_n, y_s, lambda x, y: z_sty, rng, row=(0.8, 1.3), length=(1.0, 1.7), joint=0.008,
             bevel=0.008 if detail else 0.0, wear=0.003 if detail else 0.0, mortar=MORTAR if detail else None)
    st.use(ASHLAR)
    run(st, -half - 0.95, -half + 0.95, y_n, y_s, g - 0.3, z_sty, rng, length=(1.3, 2.0))
    run(st, -half - 1.35, -half - 0.95, y_n, y_s, g - 0.3, g + 0.15, rng)

    # back wall of the right stoa, in coursed ashlar where the eye can reach it
    top_wall = eave + 0.5
    if detail:
        ashlar(st, half, half + 0.45, y_n, y_s, z_sty, top_wall, rng)
        st.plain().box(half + 0.45, half + 0.9, y_n, y_s, z_sty, top_wall)
    else:
        st.plain().box(half, half + 0.9, y_n, y_s, z_sty, top_wall)
    # end walls: the court's north wall and the south walls beside the hall
    st.plain().box(13.3, half + 0.9, y_n - 0.9, y_n, g - 0.2, top_wall)
    st.plain().box(-half - 1.35, -13.3, y_n - 0.9, y_n, g - 0.2, top_wall)
    for s in (-1, 1):
        x0, x1 = sorted((s * fh, s * (half + 0.9 + (0.45 if s < 0 else 0.0))))
        if detail:
            ashlar(st, x0, x1, y_s, y_s + 0.45, z_sty - 0.3, top_wall + 1.4, rng, along="x")
            st.plain().box(x0, x1, y_s + 0.45, y_s + 0.9, g - 0.2, top_wall + 1.4)
        else:
            st.plain().box(x0, x1, y_s, y_s + 0.9, g - 0.2, top_wall + 1.4)
        st.plain().cbox(x0, x1, y_s - 0.22, y_s + 0.95, top_wall + 1.4, top_wall + 1.85, 0.03)

    # roofs, ceilings and antefixes
    st.use("terracotta")
    pitch = 15.0
    over = cornice + 0.3
    for x0, x1 in ((axis - over, half + 1.2), (-axis + over, -half - over)):
        gable(st, x0, x1, y_n - 0.9, y_s, eave + 0.02, pitch, lip=0.42 if detail else None)
        if detail:
            tiles(st, x0, x1, y_n - 0.9, y_s, eave + 0.02, pitch)
    st.use(ASHLAR)
    for x0, x1 in ((axis - over, half + 1.2), (-axis + over, -half - over)):
        gable_end(st, x0, x1, y_n - 0.9, y_n - 0.6, eave, pitch)
        gable_end(st, x0, x1, y_s, y_s + 0.3, eave, pitch)
    st.use("cedar")
    zc = z_sty + col.height + e.architrave + e.frieze
    for x0, x1 in ((axis + w / 2, half), (-axis - w / 2, -half + w / 2)):
        st.block().box(x0, x1, y_n, y_s, zc, zc + 0.2)
        for y in ys:
            st.block().box(x0, x1, y - 0.18, y + 0.18, zc - 0.42, zc)
    if detail:
        st.use("terracotta")
        antefixes(st, axis - over + 0.05, y_n - 0.9, y_s, eave - 0.015)
        antefixes(st, -axis + over - 0.05, y_n - 0.9, y_s, eave - 0.015)
    lib.add("forecourt_stoas", st.mesh(), coll)

    furniture(ctx, coll, at, g, detail)


def furniture(ctx, coll, at, g, detail):
    """The altar off the axis, a bronze tripod and a few stone benches."""
    b = Builder("forecourt_furniture", seed=33)
    rng = random.Random(ctx.seed * 29 + 5)
    seg = 20 if detail else 10
    ax_, ay, length, width = 10.5, -47.0, 6.4, 3.0
    # two steps of laid slabs, the lower one of coarser stone, their arrises worn round
    for stone, grow, z0, z1 in ((ROUGH, 0.9, g - 0.12, g + 0.22), (ASHLAR, 0.45, g + 0.22, g + 0.44)):
        b.use(stone)
        pave(b, ax_ - width / 2 - grow, ax_ + width / 2 + grow, ay - length / 2 - grow, ay + length / 2 + grow,
             lambda x, y, z1=z1: z1, rng, row=(0.9, 1.5), length=(1.0, 1.7), joint=0.008,
             bevel=0.025 if detail else 0.0, depth=z1 - z0, wear=0.006 if detail else 0.0, repair=0.0)
    b.use(MARBLE)
    rect = (ax_ - width / 2, ax_ + width / 2, ay - length / 2, ay + length / 2)
    b.block().loft(*rect, base_profile(g + 0.44, 0.16))
    # the die in three blocks with chipped, unequally worn arrises
    cuts = [rect[2], rect[2] + 2.2, rect[2] + 4.3, rect[3]]
    for ya, yb in zip(cuts, cuts[1:]):
        b.block().cbox(rect[0], rect[1], ya + 0.003, yb - 0.003, g + 0.44 + 0.74, g + 1.6, rng.uniform(0.012, 0.04))
    b.block().loft(*rect, crown_profile(g + 1.6, 0.2))
    b.block().cbox(rect[0] - 0.1, rect[1] + 0.1, rect[2] - 0.1, rect[3] + 0.1, g + 2.2, g + 2.28, 0.01)
    # the bolsters, their ends carved as volute rosettes: an eye, a channel and a ridge
    el = -width / 2 - 0.1
    left = [(0.001, el - 0.035), (0.07, el - 0.035), (0.09, el), (0.15, el), (0.17, el - 0.03), (0.23, el - 0.03),
            (0.25, el), (0.3, el)]
    right = [(r, -z) for r, z in reversed(left)]
    for sy in (-1, 1):
        b.block().lathe(left + [(0.33, -width / 2 + 0.12), (0.27, 0.0), (0.33, width / 2 - 0.12)] + right,
                        seg + 8, centre=(ax_, ay + sy * (length / 2 - 0.34), g + 2.28 + 0.3), axis="x")

    # a bronze tripod on a stepped base, beside the altar
    tx, ty = 15.5, -40.5
    b.use(ASHLAR).block().cbox(tx - 1.0, tx + 1.0, ty - 1.0, ty + 1.0, g - 0.1, g + 0.25, 0.02)
    b.use(MARBLE).block().loft(tx - 0.62, tx + 0.62, ty - 0.62, ty + 0.62, base_profile(g + 0.25, 0.16))
    b.block().cbox(tx - 0.62, tx + 0.62, ty - 0.62, ty + 0.62, g + 0.99, g + 1.25, 0.01)
    b.block().loft(tx - 0.62, tx + 0.62, ty - 0.62, ty + 0.62, crown_profile(g + 1.25, 0.14))
    z = g + 1.85
    b.use("bronze_patina")
    b.block().lathe([(0.001, 1.9), (0.3, 1.93), (0.55, 2.08), (0.68, 2.3), (0.7, 2.5), (0.66, 2.62),
                     (0.72, 2.66), (0.7, 2.69), (0.62, 2.62), (0.001, 2.2)], seg + 4, centre=(tx, ty, z))
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.3
        top_ = (tx + 0.66 * math.cos(a), ty + 0.66 * math.sin(a), z + 2.55)
        foot = (tx + 0.95 * math.cos(a), ty + 0.95 * math.sin(a), z)
        rod(b, foot, top_, 0.045, 8 if detail else 5)
        b.block().lathe([(0.001, 0.0), (0.1, 0.0), (0.09, 0.08), (0.05, 0.16), (0.001, 0.16)], 8,
                        centre=foot, smooth=True)
        hx, hy = tx + 0.62 * math.cos(a + math.pi / 3), ty + 0.62 * math.sin(a + math.pi / 3)
        ring(b, (hx, hy, z + 2.95), 0.28, 0.035, a + math.pi / 3 + math.pi / 2, 16 if detail else 8)

    exedra(b, -21.0, -38.0, g, detail)

    # stone benches along the court, facing the axis
    b.use(ROUGH)
    for x, y in ((-22.6, -63.0), (-22.6, -53.0), (-22.6, -43.0), (22.6, -64.0), (22.6, -33.0)):
        for dy in (-1.0, 1.0):
            b.block().cbox(x - 0.25, x + 0.25, y + dy - 0.2, y + dy + 0.2, g - 0.02, g + 0.38, 0.015)
        b.block().cbox(x - 0.32, x + 0.32, y - 1.35, y + 1.35, g + 0.38, g + 0.49, 0.012)
    lib.add("forecourt_furniture", b.mesh(), coll)


def exedra(b, cx, cy, g, detail, radius=4.2):
    """Strabo's exedra with seats (17.1.8, attested; form ours): a half-round stone bench
    with a high back, open towards the court axis (+X)."""
    seg = 28 if detail else 12
    b.use(ASHLAR).plain().cbox(cx - radius - 1.0, cx + 0.6, cy - radius - 1.0, cy + radius + 1.0, g - 0.1, g + 0.2, 0.02)

    def arc(r0, r1, z0, z1, a0=-math.pi / 2, a1=math.pi / 2):
        for i in range(seg):
            t0 = a0 + (a1 - a0) * i / seg
            t1 = a0 + (a1 - a0) * (i + 1) / seg
            pts = []
            for z in (z0, z1):
                for r, t in ((r0, t0), (r1, t0), (r1, t1), (r0, t1)):
                    pts.append((cx - r * math.cos(t), cy + r * math.sin(t), z))
            b.block().hexa(pts)

    b.use(MARBLE)
    arc(radius - 0.55, radius, g + 0.2, g + 0.62)        # seat
    arc(radius - 0.48, radius - 0.05, g + 0.62, g + 0.66)  # seat lip
    arc(radius, radius + 0.35, g + 0.2, g + 1.45)        # back
    arc(radius - 0.05, radius + 0.42, g + 1.45, g + 1.58)  # back coping
    for s in (-1, 1):                                    # scrolled ends
        b.block().cbox(cx - 0.35, cx + 0.35, cy + s * (radius + 0.05) - 0.3, cy + s * (radius + 0.05) + 0.3,
                       g + 0.2, g + 1.05, 0.03)


def silt(b, x0, x1, y0, y1, top, rng, step=0.08):
    """Sediment in a channel: a lumpy bed of damp earth, a little lower in the middle,
    smooth-shaded so it takes the light as one surface."""
    nx = 6
    ny = max(1, int((y1 - y0) / step))
    lattice = 0.35
    cells = int((y1 - y0) / lattice) + 2
    lump = [[rng.uniform(-1.0, 1.0) for _ in range(4)] for _ in range(cells)]

    def noise(table, v, spacing, across):
        k = min(int(v / spacing), len(table) - 2)
        t = v / spacing - k
        a = across * 3
        j = min(int(a), 2)
        u = a - j
        row0 = table[k][j] * (1 - u) + table[k][j + 1] * u
        row1 = table[k + 1][j] * (1 - u) + table[k + 1][j + 1] * u
        return row0 * (1 - t) + row1 * t

    xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]
    ys = [y0 + (y1 - y0) * j / ny for j in range(ny + 1)]
    grid = []
    for y in ys:
        row = []
        for i, x in enumerate(xs):
            across = i / nx
            trough = 0.008 * (1.0 - (2 * across - 1) ** 2)
            z = top - trough + 0.006 * noise(lump, y - y0, lattice, across) + rng.uniform(-0.0015, 0.0015)
            row.append(b.verts([(x, y, z)])[0])
        grid.append(row)
    b.block().use("earth")
    for j in range(ny):
        for i in range(nx):
            b.face((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]), smooth=True)
    # close the bed's ends and sides down into the channel
    for i in range(nx):
        for row, z in ((grid[0], ys[0]), (grid[-1], ys[-1])):
            a, c = row[i], row[i + 1]
            low = b.verts([(a.co.x, z, top - 0.04), (c.co.x, z, top - 0.04)])
            b.face((a, c, low[1], low[0]))
    return b


def rod(b, p0, p1, r, sides=6):
    """A round bar between two points."""
    from mathutils import Vector
    a, c = Vector(p0), Vector(p1)
    d = (c - a).normalized()
    u = d.orthogonal().normalized()
    v = d.cross(u)
    rings = []
    for p in (a, c):
        rings.append(b.verts([tuple(p + r * (math.cos(2 * math.pi * i / sides) * u + math.sin(2 * math.pi * i / sides) * v))
                              for i in range(sides)]))
    b.block()
    for i in range(sides):
        j = (i + 1) % sides
        b.face((rings[0][i], rings[0][j], rings[1][j], rings[1][i]), smooth=True)


def ring(b, centre, radius, r, heading, segments=12):
    """A vertical ring handle in the plane that contains `heading`."""
    cx, cy, cz = centre
    b.block()
    rings = []
    for i in range(segments):
        t = 2 * math.pi * i / segments
        px, pz = radius * math.cos(t), radius * math.sin(t)
        loop = []
        for k in range(6):
            q = 2 * math.pi * k / 6
            rr = px + r * math.cos(q) * math.cos(t)
            zz = pz + r * math.cos(q) * math.sin(t)
            off = r * math.sin(q)
            loop.append((cx + rr * math.cos(heading) - off * math.sin(heading),
                         cy + rr * math.sin(heading) + off * math.cos(heading), cz + zz))
        rings.append(b.verts(loop))
    for i in range(segments):
        a_, c_ = rings[i], rings[(i + 1) % segments]
        for k in range(6):
            m = (k + 1) % 6
            b.face((a_[k], a_[m], c_[m], c_[k]), smooth=True)


# -- the colonnaded walk ------------------------------------------------------------------
def syssition(ctx):
    """ax-syssition's dining hall west of the walk (its own module and group), or None. The
    walk gives up the dark room behind one door and the Mouseion's rooms clear its footprint
    only when that group is in the shot, so no other shot shows a hole where it would be."""
    if "syssition" not in (getattr(ctx, "groups", None) or ()):
        return None
    return D.get("syssition")


def walk(ctx, coll, at):
    W = D.walk
    detail = ctx.detail
    g = at.ground
    y_n, y_s = at.walk_far, at.forecourt_far
    ax = W.width / 2
    outer = ax + W.stoa_depth                     # back wall of the west stoa
    east = ax + W.east_outer_row_offset            # outer row of the open east stoa
    z_sty = g + W.stylobate
    col = W.column
    e = W.entablature
    w = col.upper_diameter * 1.1
    rng = random.Random(ctx.seed * 17 + 9)

    doric = [orders.column_variant_mesh(col, "doric", detail, v) for v in range(1, 7)]
    n = round(W.length / W.bay)
    ys = [y_n + (k + 0.5) * W.bay for k in range(n)]
    run_ent = orders.entablature_mesh(W.length, e, width=w, style="doric", detail=detail)
    cornice, ent_h = reach(run_ent, e, w)
    eave = z_sty + col.height + ent_h
    for row, (tag, x) in enumerate((("L", -ax), ("R", ax), ("O", -east))):
        for k, y in enumerate(ys):
            lib.add(f"walk_column_{tag}{k:02d}", doric[orders.variant_of(k, row) - 1], coll, loc=(x, y, z_sty))
        lib.add(f"walk_entablature_{tag}", run_ent, coll, loc=(x, y_n, z_sty + col.height))

    # paving: the open middle falls to a central drain; the stoas are a step up
    floor = Builder("walk_paving", seed=51).use(PAVING)
    lip = 0.22
    kw = 0.34                                      # the kerb stones that line the drain
    kerb = ax - 1.3

    def fall(x, y):
        return g - W.cross_fall * (kerb - abs(x))

    for s in (-1, 1):
        x0, x1 = sorted((s * (lip + kw), s * kerb))
        pave(floor, x0, x1, y_n, y_s, fall, rng, row=(0.65, 1.05), length=(0.8, 1.45), joint=0.009,
             bevel=0.009 if detail else 0.0, wear=0.006 if detail else 0.0, mortar=MORTAR if detail else None)
    # the drain: a shallow channel between two lines of long kerb stones, silted up with damp
    # earth, so it reads as a used gutter, not a trench
    bed = fall(lip, 0) - 0.045
    run(floor, -lip, lip, y_n, y_s, g - 0.4, bed, rng, length=(1.0, 1.6))
    kerbs(floor, lip, kw, y_n, y_s, fall(lip + kw, 0), g - 0.4, rng, detail)
    if detail:
        silt(floor, -lip - 0.01, lip + 0.01, y_n, y_s, bed + 0.024, rng, 0.08 if detail > 1 else 0.2)
    floor.use(PAVING)
    floor.use(ASHLAR)
    for s in (-1, 1):
        run(floor, s * kerb, s * (kerb + 0.35), y_n, y_s, g - 0.3, g + 0.15, rng)
        run(floor, s * (kerb + 0.35), s * (ax + 0.95), y_n, y_s, g - 0.3, z_sty, rng, length=(1.3, 2.1))
    run(floor, -east - 0.95, -east + 0.95, y_n, y_s, g - 0.3, z_sty, rng, length=(1.3, 2.1))
    run(floor, -east - 1.3, -east - 0.95, y_n, y_s, g - 0.3, g + 0.15, rng)
    floor.use(PAVING)
    for xa, xb in ((ax + 0.95, outer), (-east + 0.95, -ax - 0.95)):
        pave(floor, xa, xb, y_n, y_s, lambda x, y: z_sty, rng, row=(0.8, 1.3), length=(1.0, 1.7), joint=0.008,
             bevel=0.008 if detail else 0.0, wear=0.003 if detail else 0.0, mortar=MORTAR if detail else None)
    lib.add("walk_paving", floor.mesh(), coll)

    # the far stoa's back wall, with doors into the rooms of the Mouseion and a bench run
    dining = syssition(ctx)
    st = Builder("walk_stoas", seed=52).use(ASHLAR)
    top_wall = eave + 0.6
    door_w, door_h = 2.6, 5.4
    doors = [ys[k] + W.bay / 2 for k in (3, 11, 20, 29) if k < n - 1]
    holes = [(y - door_w / 2, y + door_w / 2, z_sty - 1.0, z_sty + door_h) for y in doors]
    if detail:
        ashlar(st, outer, outer + 0.45, y_n, y_s, z_sty, top_wall, rng, holes=holes)
    else:
        st.plain().box(outer, outer + 0.45, y_n, y_s, z_sty, top_wall)
    cuts = [y_n] + [c for y in doors for c in (y - door_w / 2, y + door_w / 2)] + [y_s]
    for ya, yb in zip(cuts[::2], cuts[1::2]):
        st.plain().box(outer + 0.45, outer + 0.9, ya, yb, z_sty, top_wall)
    for y in doors:
        st.plain().box(outer + 0.45, outer + 0.9, y - door_w / 2, y + door_w / 2, z_sty + door_h, top_wall)
        if not detail:
            st.plain().box(outer, outer + 0.45, y - door_w / 2, y + door_w / 2, z_sty + door_h, top_wall)
    st.use(MARBLE)
    for y in doors:
        y0, y1 = y - door_w / 2, y + door_w / 2
        st.block().cbox(outer - 0.14, outer + 0.05, y0 - 0.5, y0, z_sty, z_sty + door_h, 0.02)
        st.block().cbox(outer - 0.14, outer + 0.05, y1, y1 + 0.5, z_sty, z_sty + door_h, 0.02)
        st.block().cbox(outer - 0.16, outer + 0.05, y0 - 0.75, y1 + 0.75, z_sty + door_h, z_sty + door_h + 0.75, 0.02)
        st.block().cbox(outer - 0.42, outer + 0.05, y0 - 0.95, y1 + 0.95, z_sty + door_h + 0.75,
                        z_sty + door_h + 0.98, 0.02)
        # the dark room beyond, except where the scholars' dining hall opens off this door
        if dining is not None and abs(y - dining.door_y) < 0.1:
            continue
        st.use("stucco_white")
        room = (outer + 0.9, outer + 6.0, y - 3.5, y + 3.5, z_sty, z_sty + 6.5)
        st.block().box(room[0], room[1], room[2], room[3], room[4] - 0.2, room[4])
        st.block().box(room[0], room[1], room[2], room[3], room[5], room[5] + 0.2)
        st.block().box(room[1], room[1] + 0.2, room[2], room[3], room[4], room[5])
        st.block().box(room[0], room[1], room[2] - 0.2, room[2], room[4], room[5])
        st.block().box(room[0], room[1], room[3], room[3] + 0.2, room[4], room[5])
        st.use(MARBLE)
    st.use(ROUGH)
    bench = [y_n + 0.3] + [c for y in doors for c in (y - door_w / 2 - 0.8, y + door_w / 2 + 0.8)] + [y_s - 0.3]
    for ya, yb in zip(bench[::2], bench[1::2]):
        y = ya
        while y < yb - 0.5:
            st.block().cbox(outer - 0.5, outer, y + 0.1, y + 0.45, z_sty - 0.02, z_sty + 0.38, 0.012)
            y += 1.9
        y = ya
        while y < yb - 0.3:
            yb_ = min(yb, y + rng.uniform(1.6, 2.4))
            st.block().cbox(outer - 0.58, outer, y + 0.004, yb_ - 0.004, z_sty + 0.38, z_sty + 0.47, 0.01)
            y = yb_

    # roofs, ceilings, end walls, antefixes
    pitch = 15.0
    over = cornice + 0.3
    spans = ((ax - over, outer + 1.2), (-ax + over, -east - over))
    st.use("terracotta")
    for x0, x1 in spans:
        gable(st, x0, x1, y_n, y_s, eave + 0.02, pitch, lip=0.42 if detail else None)
        if detail:
            tiles(st, x0, x1, y_n, y_s, eave + 0.02, pitch)
    st.use(ASHLAR)
    for x0, x1 in spans:
        gable_end(st, x0, x1, y_n, y_n + 0.3, eave, pitch)
        gable_end(st, x0, x1, y_s - 0.3, y_s, eave, pitch)
    st.plain().box(ax + w / 2, outer + 0.9, y_s - 0.9, y_s, z_sty, eave)
    st.use("cedar")
    zc = z_sty + col.height + e.architrave + e.frieze
    for x0, x1 in ((ax + w / 2, outer), (-ax - w / 2, -east + w / 2)):
        st.block().box(x0, x1, y_n, y_s, zc, zc + 0.22)
        for y in ys:
            st.block().box(x0, x1, y - 0.22, y + 0.22, zc - 0.55, zc)
    if detail:
        st.use("terracotta")
        antefixes(st, ax - over + 0.05, y_n, y_s, eave - 0.015)
        antefixes(st, -ax + over - 0.05, y_n, y_s, eave - 0.015)
        antefixes(st, -east - over + 0.05, y_n, y_s, eave - 0.015)
    lib.add("walk_stoas", st.mesh(), coll)


# -- the world beyond the walls -----------------------------------------------------------
def beyond(ctx, coll, at):
    """Neighbouring buildings as masses: flat-roofed blocks with cornices and parapets,
    tiled roofs, a temple. Invention; kept low on the sun side so the morning light
    reaches the court and the walk."""
    rng = random.Random(ctx.seed * 19 + 4)
    g = at.ground
    detail = ctx.detail
    y_n = at.walk_far
    b = Builder("beyond", seed=41)

    def openings(x0, x1, y0, y1, h, stone):
        """Storeys marked by string courses and rows of shuttered windows: at a distance
        these human-sized openings are what tell the eye how big a building is."""
        storey = rng.uniform(4.0, 4.6)
        levels = int((h - 1.5) // storey)
        for level in range(1, levels + 1):
            z = g + level * storey
            b.use(stone).block().box(x0 - 0.14, x1 + 0.14, y0 - 0.14, y1 + 0.14, z - 0.13, z + 0.13)
        b.use("wood_dark")
        faces = ((x0, x1, y0, "y"), (x0, x1, y1, "y"), (y0, y1, x0, "x"), (y0, y1, x1, "x"))
        for level in range(levels + 1):
            sill = g + level * storey + (2.2 if level == 0 else 1.0)
            tall = 0.8 if level == 0 else rng.uniform(1.0, 1.45)
            if sill + tall > g + h - 0.8:
                continue
            for a0, a1, at_, normal in faces:
                count = int((a1 - a0 - 3.0) // rng.uniform(4.5, 7.0))
                if count < 1:
                    continue
                step = (a1 - a0) / (count + 1)
                for i in range(1, count + 1):
                    if rng.random() < (0.55 if level == 0 else 0.3):   # blank stretches, few ground openings
                        continue
                    c = a0 + i * step + rng.uniform(-0.6, 0.6)
                    wide = rng.uniform(0.55, 0.95)
                    if normal == "y":
                        b.block().box(c - wide / 2, c + wide / 2, at_ - 0.04, at_ + 0.04, sill, sill + tall)
                    else:
                        b.block().box(at_ - 0.04, at_ + 0.04, c - wide / 2, c + wide / 2, sill, sill + tall)

    def block(x0, x1, y0, y1, h, roof="flat"):
        # stuccoed and painted, as Alexandrian houses were; bare stone masses read unfinished
        stone = "stucco_white"
        b.use(stone).plain().box(x0, x1, y0, y1, g - 0.5, g + h)
        if detail:
            openings(x0, x1, y0, y1, h, stone)
            b.use(stone)
            b.block().loft(x0, x1, y0, y1, crown_profile(g + h - 0.6, 0.42))
        if roof == "flat":
            if not detail:
                b.block().box(x0 - 0.3, x1 + 0.3, y0 - 0.3, y1 + 0.3, g + h - 0.45, g + h)
            else:
                for xa, xb, ya, yb in ((x0, x1, y0, y0 + 0.35), (x0, x1, y1 - 0.35, y1),
                                       (x0, x0 + 0.35, y0, y1), (x1 - 0.35, x1, y0, y1)):
                    b.block().box(xa, xb, ya, yb, g + h, g + h + 1.0)
        else:
            b.use("terracotta")
            if roof == "gable_y":
                gable(b, x0 - 0.5, x1 + 0.5, y0 - 0.5, y1 + 0.5, g + h, 17.0, thick=0.4)
                b.use(stone)
                for ya in (y0, y1 - 0.3):       # close the gable ends under the roof
                    gable_end(b, x0, x1, ya, ya + 0.3, g + h, 17.0)
            else:
                ym = (y0 + y1) / 2
                rise = (y1 - y0) / 2 * math.tan(math.radians(17.0))
                b.block().prism([(y0 - 0.5, g + h), (ym, g + h + rise), (y1 + 0.5, g + h)], "x", x0 - 0.5, x1 + 0.5)
            b.use(stone)

    # the Mouseion's rooms behind the far stoa of the walk, cut back clear of the scholars'
    # dining hall when that is in the shot
    dining = syssition(ctx)
    y = y_n
    while y < at.forecourt_far - 4:
        y1 = min(at.forecourt_far, y + rng.uniform(18, 30))
        x1, h = rng.uniform(24, 32), rng.uniform(13.5, 16.5)
        pieces = [(y, y1)]
        if dining is not None:
            fx0, fx1, fy0, fy1 = dining.footprint
            if fx0 < x1 and 14.0 < fx1:
                pieces = [(a, c) for a, c in ((y, min(y1, fy0 - 0.5)), (max(y, fy1 + 0.5), y1)) if c - a > 4.0]
        for a, c in pieces:
            block(14.0, x1, a, c, h)
        y = y1 + rng.uniform(0.0, 3.0)
    # right of the forecourt and along the hall
    for x0, x1, y0, y1, h, roof in (
            (34.5, 52, -78, -50, 18.5, "flat"), (34.5, 47, -46, -20, 22.0, "gable_y"),
            (36, 58, -16, 8, 19.0, "flat"), (56, 80, -70, -30, 24.0, "flat"), (62, 90, -24, 20, 27.0, "gable_y"),
            (24, 44, 12, 48, 21.0, "flat"), (24, 40, 56, 100, 23.5, "gable_y"), (50, 76, 30, 70, 26.0, "flat"),
            (-44, -24, 14, 44, 16.0, "flat"), (-42, -24, 54, 98, 18.0, "gable_y"),
            (-90, -62, 40, 90, 20.0, "flat"), (-120, -96, -10, 34, 22.0, "gable_y"),
            (-150, -110, -90, -40, 18.0, "gable_y"), (-140, -104, -170, -110, 16.0, "flat"),
            (-200, -160, -60, 40, 24.0, "flat"), (100, 140, -120, -60, 21.0, "flat"),
            (95, 130, 40, 100, 25.0, "gable_y"), (-70, -44, 110, 160, 20.0, "flat"),
            (30, 70, 120, 170, 22.0, "flat")):
        block(x0, x1, y0, y1, h, roof)
    # a temple in the palace grounds, its roof above the garden wall
    temple(b, -128.0, -40.0, g, detail)
    # the garden wall on the sun side, low so the light comes over it
    b.use("stucco_white")
    b.block().box(-60.0, -59.4, y_n, 30.0, g - 0.3, g + 2.8)
    b.block().box(-60.0, -13.3 - 0.0, 30.0, 30.6, g - 0.3, g + 2.8)
    # ground: the garden on the sun side, and beaten earth under everything else (kept
    # below the drained paving, whose joints show it)
    b.use("earth")
    walk_edge = D.walk.width / 2 + D.walk.east_outer_row_offset + 1.35     # outside the east krepis
    court_edge = D.approach.forecourt.width / 2 + 1.4
    b.block().box(-59.4, -walk_edge, y_n, at.forecourt_far - 0.9, g - 0.3, g - 0.012)
    b.block().box(-59.4, -court_edge, at.forecourt_far - 0.9, 30.0, g - 0.3, g - 0.012)
    b.use("sand").block().box(-600.0, 600.0, y_n, 800.0, g - 0.8, g - 0.42)
    lib.add("beyond", b.mesh(), coll)


# Palms stand where the low sun throws their shadows away from the court and the walk
# (east of the right-hand stoa, behind the hall's flanks, deep in the palace garden), so
# the colonnade shadows on the paving stay clean. Invention.
PALMS = ((36.5, -48.0), (40.2, -47.4), (34.3, -18.2), (49.5, -33.0), (53.0, -45.0), (60.0, -20.0),
         (-27.0, 6.0), (-33.5, 2.5), (-40.5, 8.5), (-50.0, 21.0), (-55.0, -6.0), (-66.0, 30.0),
         (70.0, 30.0), (86.0, -40.0), (101.0, 12.0), (-75.0, -40.0))


def palms(ctx, coll, at):
    from ..kit.approach_palms import palm_mesh
    rng = random.Random(ctx.seed * 23 + 2)
    # trunks of 9 to 14 m: date palms of that height are common, and the 19.7 m columns
    # then stand well above them, which tells the eye how big the porch is
    variants = [palm_mesh(f"approach_palm_{i}", 101 + i, ctx.detail, h) for i, h in enumerate((9.5, 11.5, 13.5))]
    for k, (x, y) in enumerate(PALMS):
        scale = rng.uniform(0.92, 1.06)
        lib.add(f"palm_{k:02d}", variants[k % len(variants)], coll, loc=(x, y, at.ground - 0.05),
                rot=(0.0, 0.0, rng.uniform(0.0, 2 * math.pi)), scale=(scale, scale, scale))


def temple(b, cx, cy, g, detail):
    """A prostyle temple as a mass: podium, cella, front columns, pediment roof."""
    w, l, h = 18.0, 34.0, 12.0
    b.use(ASHLAR).plain().box(cx - w / 2, cx + w / 2, cy - l / 2, cy + l / 2, g - 0.3, g + 2.0)
    b.use("stucco_white").block().box(cx - w / 2 + 2.0, cx + w / 2 - 2.0, cy - l / 2 + 6, cy + l / 2 - 1.0, g + 2.0, g + h)
    b.use(MARBLE)
    for i in range(6):
        x = cx - w / 2 + 1.6 + i * (w - 3.2) / 5
        b.block().lathe([(0.75, 0.0), (0.62, h - 2.9), (0.9, h - 2.4), (0.9, h - 2.0)], 12 if detail else 8,
                        centre=(x, cy - l / 2 + 1.6, g + 2.0), smooth=True)
    b.block().box(cx - w / 2 + 0.6, cx + w / 2 - 0.6, cy - l / 2 + 0.6, cy + l / 2 - 0.6, g + h, g + h + 2.2)
    rise = (w / 2) * math.tan(math.radians(14))
    b.use("terracotta").block().prism([(cx - w / 2 + 0.3, g + h + 2.2), (cx, g + h + 2.2 + rise),
                                       (cx + w / 2 - 0.3, g + h + 2.2)], "y", cy - l / 2 + 0.4, cy + l / 2 - 0.4)
