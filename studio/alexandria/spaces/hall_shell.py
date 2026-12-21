"""The shell of the great hall: floor, aisle walls with the roll niches, galleries, cedar
ceilings, the entrance wall with the great door, the far wall with the great opening and
the shrine of the Muses, and the plain exterior with its tiled roofs.

Light discipline: the hall is a closed box. Daylight enters only through the clerestory
(orders session), the far opening and the door. Every closure here is a solid that
overlaps its neighbours instead of meeting them edge to edge.

Evidence, analogy, invention (see also dimensions.json):
  * Coursed ashlar with orthostat dado: Greek wall construction (attested practice).
  * Roll niches in tiers with galleries: analogy with Pergamon and the Library of Celsus;
    their layout comes from config.niches().
  * Great door: frame, consoles and hood after the Erechtheion north door (analogy);
    bronze-clad leaves after Hellenistic tomb doors (analogy).
  * Coffered cedar ceiling, galleries on stone consoles, balustrades, the shrine of the
    Muses with nine plinths and an altar: our design.

Owner: the shell session.
"""
import math

import bpy
from mathutils import Vector

from .. import lib
from ..config import D, niches
from ..kit import ceiling, masonry
from ..kit.ceiling import Part           # masonry's Part, with the random value the materials read
from ..kit.masonry import frame

# --- our numbers (invention), derived from the shared ones where they can be ----------
DECK = 0.30                 # gallery deck: boards on joists
PLANKS = 0.08               # the deck's planks; the joists fill the rest of DECK below them
JOIST = 0.16                # joist width; eight joists to a bay, one on each bay line
BEAM = 0.30                 # transverse gallery beam under the deck
CONSOLE = 1.20              # height of a gallery console
AISLE_BEAM = 0.60           # aisle ceiling beams hang 21.0 to 21.6
AISLE_BOARDS = 0.15
AISLE_ROOF_PITCH = 9.0      # degrees: a low Greek pitch, so the eaves clear the aisle ceiling
AISLE_ROOF_THICK = 0.25
EAVE_OVERHANG = 0.8         # aisle eaves beyond the outer wall face
NAVE_EAVE = 1.3             # nave eaves beyond the clerestory's outer face, cut back if they would
                            # shade the clerestory openings (see geometry)
NAVE_ROOF_PITCH = 13.0
NAVE_ROOF_THICK = 0.30
BAND = 0.6                  # width of the dark floor bands
FAR_SPLAY = 0.75            # the far window's reveal opens this much each way toward the hall
NEAR = 25.0                 # at detail 1 ashlar blocks are modelled within this distance of the
                            # door; at detail 2 along the whole wall (the stacks shot is close)


def build(ctx):
    hall = D.hall
    coll = lib.collection("hall_shell")
    g = geometry()
    floor(ctx, coll, g)
    for side in (-1, 1):
        aisle_wall(ctx, coll, g, side)
    galleries(ctx, coll, g)
    stairs(ctx, coll, g)
    nave_ceiling(ctx, coll, g)
    aisle_ceilings(ctx, coll, g)
    end_walls(ctx, coll, g)
    door(ctx, coll, g)
    far_opening(ctx, coll, g)
    shrine(ctx, coll, g)
    roofs(ctx, coll, g)
    exterior(ctx, coll, g)
    del hall


class G(dict):
    __getattr__ = dict.__getitem__


def geometry():
    hall = D.hall
    g = G()
    g["L"] = hall.length
    g["bay"] = hall.bay
    g["bays"] = hall.bays
    g["t"] = hall.wall_thickness
    g["nave"] = hall.nave_width / 2
    g["inner"] = hall.nave_width / 2 + hall.aisle_width
    g["outer"] = g["inner"] + hall.wall_thickness
    g["top"] = hall.ceiling.clear_height + hall.ceiling.beam_depth
    g["pier"] = hall.clerestory.pier_depth / 2
    g["ground"] = -D.approach.podium_height
    g["levels"] = list(hall.aisle.gallery_levels)
    g["deep"] = hall.aisle.gallery_depth
    g["sill"] = hall.aisle.niche.first_sill
    g["ndepth"] = hall.aisle.niche.depth
    g["aisle_top"] = hall.aisle.clear_height + AISLE_BEAM + AISLE_BOARDS
    g["slope_a"] = math.tan(math.radians(AISLE_ROOF_PITCH))
    g["slope_n"] = math.tan(math.radians(NAVE_ROOF_PITCH))
    clerestory = hall.clerestory
    g["cl_in"] = g["nave"] - g["pier"]              # inner face of the clerestory wall
    g["cl_out"] = g["nave"] + g["pier"]             # its outer face, over the aisle roof
    g["roof_in"] = g["cl_out"] - 0.2                # the aisle roof dies 0.2 m into that wall
    g["roof_top"] = min(23.85, clerestory.sill - 0.35)   # brief: below 24.0 and under the sill
    g["eave"] = g["outer"] + EAVE_OVERHANG
    g["gable"] = g["cl_out"] + 0.6                  # gable walls above the aisle roofs
    g["nave_under"] = g["top"] + 0.45               # nave roof underside at its eaves
    # The eaves must not shade the clerestory openings. Under a hall sun every metre of
    # overhang shades tan(elevation) / sin(angle off the axis) metres of the wall below it
    # (2.26 m at 09:58); on the 30 m section the 1.3 m eaves shaded the top of every opening.
    drop = max(math.tan(math.radians(sun.elevation))
               / abs(math.sin(math.radians(sun.azimuth - D.site.hall_axis_azimuth)))
               for key, sun in D.sun.items() if key.startswith("hall"))
    g["nave_eave"] = g["cl_out"] + min(NAVE_EAVE, (g["nave_under"] - clerestory.head) / drop)
    return g


def aisle_roof_under(g, ax):
    """Underside of the aisle roof at |x| = ax."""
    return g.roof_top - (ax - g.roof_in) * g.slope_a - AISLE_ROOF_THICK


def nave_roof_under(g, ax):
    return g.nave_under + (g.nave_eave - ax) * g.slope_n


# --------------------------------------------------------------------------------------
# Floor
# --------------------------------------------------------------------------------------
def floor(ctx, coll, g):
    """Honed slabs on the 1.8 m module, joints on a grid centred on the axis as the materials
    library draws them. Dark basalt bands 0.6 m wide, each centred on a joint line: across the
    hall on every bay line, and along it in front of each colonnade (against the column plinths)
    and half a bay either side of the axis, so the middle of the nave is a run of 5.4 m squares.
    After Neon's paintover of the reveal: the bands give the floor its perspective."""
    slab = D.kit.paving.slab
    joint = D.kit.paving.joint
    band = BAND
    base = Part("floor_base")
    base.box(-g.outer, g.outer, -g.t, g.L + g.t, g.ground, -0.006, "limestone_rough")
    lib.add("floor_base", base.mesh(), coll)

    # joint lines: x = +/- slab/2 + n*slab (clipped to the aisle walls), y = n*slab from the door
    xj = sorted({round(s * (slab / 2 + n * slab), 4) for n in range(0, 12) for s in (-1, 1)
                 if slab / 2 + n * slab < g.inner} | {-g.inner, g.inner})
    yj = [round(n * slab, 6) for n in range(int(round(g.L / slab)) + 1)]
    # band centre lines, all on joints
    plinth = D.hall.column.plinth_side
    stylo = max(x for x in xj if x <= g.nave - plinth / 2 - band / 2 + 1e-6)
    x_bands = [(s * c - band / 2, s * c + band / 2) for c in (g.bay / 2, stylo) for s in (-1, 1)]
    y_bands = [(max(0.0, k * g.bay - band / 2), min(g.L, k * g.bay + band / 2)) for k in range(g.bays + 1)]

    def cuts(joints, bands, lo, hi):
        inside = lambda v: any(b0 + 1e-6 < v < b1 - 1e-6 for b0, b1 in bands)
        pts = {round(v, 6) for v in joints if not inside(v)} | {round(v, 6) for b in bands for v in b}
        return sorted(v for v in pts if lo - 1e-6 <= v <= hi + 1e-6)

    def in_band(a0, a1, bands):
        c = (a0 + a1) / 2
        return any(b0 - 1e-6 <= c <= b1 + 1e-6 for b0, b1 in bands)

    xs = cuts(xj, x_bands, -g.inner, g.inner)
    ys = cuts(yj, y_bands, 0.0, g.L)
    part = Part("floor")
    xy = frame((0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 1.0, 0.0))
    rough = 0.0 if ctx.detail == 0 else 1.0
    for j, (y0, y1) in enumerate(zip(ys, ys[1:])):
        across = in_band(y0, y1, y_bands)
        for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
            dark = across or (abs((x0 + x1) / 2) < g.nave and in_band(x0, x1, x_bands))
            r1, r2, r3 = (masonry.jitter(i, j, s) for s in (1, 2, 3))
            part.current_rand = r1
            part.tile(xy, x0, x1, y0, y1, joint, "basalt_black" if dark else "paving_marble",
                      lift=rough * (r1 - 0.5) * 0.0016,
                      tilt=(rough * (r2 - 0.5) * 0.0012, rough * (r3 - 0.5) * 0.0012))
    lib.add("floor", part.mesh(), coll)

    # the threshold of the great door: one block of red granite
    door_w = D.hall.entrance.door_width / 2
    sill = Part("threshold")
    sill.box(-door_w - 0.25, door_w + 0.25, -g.t, 0.0, -0.5, 0.012, "granite_red")
    lib.add("threshold", sill.mesh(), coll)


# --------------------------------------------------------------------------------------
# Aisle walls
# --------------------------------------------------------------------------------------
def niche_layout(side):
    """Per bay: (y0, y1, [(z0, z1), ...]) of this side's recesses, tiers merged."""
    bays = {}
    for n in niches():
        if n.side != side:
            continue
        y0, y1, spans = bays.setdefault(n.bay, (n.y0, n.y1, []))
        spans.append((n.z0, n.z1))
    layout = []
    for bay in sorted(bays):
        y0, y1, spans = bays[bay]
        spans.sort()
        merged = [list(spans[0])]
        for z0, z1 in spans[1:]:
            if z0 <= merged[-1][1] + 1e-6:
                merged[-1][1] = max(merged[-1][1], z1)
            else:
                merged.append([z0, z1])
        layout.append((y0, y1, [tuple(m) for m in merged]))
    return layout


def aisle_wall(ctx, coll, g, side):
    """One aisle wall, written for the left side (x < 0) and mirrored for the right."""
    name = "aisle_wall_" + ("L" if side < 0 else "R")
    part = Part(name, mirror_x=side > 0)
    face = -g.inner                      # inner face (left wall)
    back = face - g.ndepth               # back of the niches
    top = g.aisle_top
    skin = ctx.detail >= 1
    inset = 0.016 if skin else 0.0
    core_top = aisle_roof_under(g, g.outer) - 0.02

    # the core, from the floor base to the roof
    part.box(-g.outer, back, -g.t, g.L + g.t, -0.006, core_top, "limestone_ashlar")
    # the dado: red granite orthostats on a grey plinth, with a grey crown at the niche sills
    part.box(back, face - (0.009 if skin else 0.0), 0.0, g.L, -0.006, g.sill, "granite_red")
    part.box(face, face + 0.08, 0.0, g.L, -0.004, 0.18, "granite_grey")
    part.box(face, face + 0.06, 0.0, g.L, g.sill - 0.08, g.sill, "granite_grey")
    if skin:
        fr = frame((face, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
        slab = D.kit.paving.slab
        ys = [0.0] + [slab / 2 + n * slab for n in range(int(g.L / slab) + 1) if 0 < slab / 2 + n * slab < g.L] + [g.L]
        for i, (a0, a1) in enumerate(zip(ys, ys[1:])):
            part.current_rand = masonry.jitter(i, side, 9)
            part.tile(fr, a0, a1, 0.18, g.sill - 0.08, 0.006, "granite_red", lift=0.001 * part.current_rand)
        part.current_rand = 0.0

    # the face layer: piers between the niches and bands between the tiers
    layout = niche_layout(side)
    pieces = []          # (y0, y1, z0, z1)
    edges = [0.0]
    for y0, y1, spans in layout:
        edges += [y0, y1]
    edges.append(g.L)
    for a, b in zip(edges[0::2], edges[1::2]):
        if b - a > 1e-4:
            pieces.append((a, b, g.sill, top))
    for y0, y1, spans in layout:
        z = g.sill
        for z0, z1 in spans:
            if z0 - z > 1e-4:
                pieces.append((y0, y1, z, z0))
            z = z1
        if top - z > 1e-4:
            pieces.append((y0, y1, z, top))
    fr = frame((face, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
    ashlar = D.kit.ashlar
    for y0, y1, z0, z1 in pieces:
        near = skin and (ctx.detail >= 2 or y0 < NEAR)
        part.box(back, face - (inset if near else 0.0), y0, y1, z0, z1, "limestone_ashlar")
        if near:
            # courses and joints exactly where the materials library paints them (from z = 0)
            masonry.ashlar(part, fr, y0, y1, z0, z1, "limestone_ashlar", course=ashlar.course_height,
                           block=ashlar.block_length, bevel=ashlar.bevel, base=0.0, vary=0.0, key=1 + side)

    # string course over the ground-floor niches: the gallery deck rests on it
    first = g.levels[0]
    part.box(face, face + 0.10, 0.0, g.L, first - DECK - 0.2, first - DECK, "marble_white")
    # bearing ledge under the aisle ceiling beams
    clear = D.hall.aisle.clear_height
    part.box(face, face + 0.12, 0.0, g.L, clear - 0.1, clear, "marble_white")

    # gallery decks, edge beams and joists; a plinth course at the foot of each gallery storey
    for level in g.levels:
        part.box(face, face + 0.05, 0.0, g.L, level - 0.004, level + 0.22, "marble_white")
        boards = ctx.detail >= 1
        part.box(face, face + g.deep - 0.15, 0.0, g.L, level - PLANKS + (0.006 if boards else 0.0),
                 level - (0.006 if boards else 0.0), "cedar", skip="x")
        if boards:
            deck_boards(part, face, face + g.deep - 0.30, 0.0, g.L, level, key=int(level))
            deck_boards(part, face, face + g.deep - 0.30, 0.0, g.L, level - PLANKS, key=int(level), under=True)
        # joists from the wall to the edge beam, on the bay lines over the consoles' beams and
        # seven between: the gallery soffit reads as timber
        count = g.bays * 8
        for j in range(count + 1):
            y = min(max(j * g.bay / 8, JOIST / 2), g.L - JOIST / 2)
            part.current_rand = masonry.jitter(j, int(level), 11)
            part.box(face, face + g.deep - 0.30, y - JOIST / 2, y + JOIST / 2, level - DECK, level - PLANKS,
                     "cedar", skip="xZ")
        part.current_rand = 0.0
        part.box(face + g.deep - 0.30, face + g.deep, 0.0, g.L, level - DECK - BEAM, level + 0.10, "cedar")
        if ctx.detail >= 1:
            edge = face + g.deep
            part.box(edge, edge + 0.035, 0.0, g.L, level - 0.02, level + 0.10, "cedar")          # kerb nosing
            part.box(edge, edge + 0.02, 0.0, g.L, level - 0.32, level - 0.26, "cedar")           # bead
            part.box(edge, edge + 0.045, 0.0, g.L, level - DECK - BEAM, level - DECK - BEAM + 0.07, "cedar")
    lib.add(name, part.mesh(), coll)

    # pilasters on the bay lines, one per storey, and the consoles that carry the galleries
    storeys = [(g.sill, g.levels[0] - DECK - BEAM - CONSOLE)]
    storeys.append((g.levels[0], g.levels[1] - DECK - BEAM - CONSOLE))
    storeys.append((g.levels[1], clear))
    rot = (0.0, 0.0, math.pi) if side > 0 else (0.0, 0.0, 0.0)
    x = side * g.inner
    console_mesh = console(ctx.detail, g.deep)
    for s, (z0, z1) in enumerate(storeys):
        mesh = pilaster(z1 - z0, ctx.detail)
        for k in range(1, g.bays):
            lib.add(f"pilaster_{name[-1]}{s}_{k:02d}", mesh, coll, loc=(x, k * g.bay, z0), rot=rot)
    for level in g.levels:
        for k in range(1, g.bays):
            lib.add(f"console_{name[-1]}_{level:.0f}_{k:02d}", console_mesh, coll,
                    loc=(x, k * g.bay, level - DECK - BEAM), rot=rot)
    # a moulded frame round every storey of recesses: jambs and a sill nosing
    for b, (y0, y1, spans) in enumerate(layout):
        for z0, z1 in spans:
            mesh = niche_frame(y1 - y0, z1 - z0, z0 > g.sill + 1e-3, ctx.detail)
            lib.add(f"niche_frame_{name[-1]}_{b:02d}_{z0:.1f}", mesh, coll, loc=(x, (y0 + y1) / 2, z0), rot=rot)


def deck_boards(part, x0, x1, y0, y1, z, key=0, under=False):
    """Cedar planks along the gallery, about 0.24 m wide and 3 to 5 m long with staggered
    butt joints, each a chamfered tile so the joints are real. `under` lays the same planks'
    undersides, facing down, for the soffit between the joists."""
    if under:
        yx = frame((0.0, 0.0, z), (0.0, 1.0, 0.0), (1.0, 0.0, 0.0))          # normal -z

        def lay(a0, a1, b0, b1, bevel, lift):
            part.tile(yx, b0, b1, a0, a1, bevel, "cedar", lift=lift)
    else:
        xy = frame((0.0, 0.0, z), (1.0, 0.0, 0.0), (0.0, 1.0, 0.0))

        def lay(a0, a1, b0, b1, bevel, lift):
            part.tile(xy, a0, a1, b0, b1, bevel, "cedar", lift=lift)
    n = max(1, round((x1 - x0) / 0.24))
    width = (x1 - x0) / n
    for i in range(n):
        a0, a1 = x0 + i * width, x0 + (i + 1) * width
        y = y0 - masonry.jitter(i, key, 5) * 4.0
        j = 0
        while y < y1:
            length = 3.0 + 2.0 * masonry.jitter(i, j, key, 6)
            b0, b1 = max(y, y0), min(y + length, y1)
            if b1 - b0 > 0.3:
                part.current_rand = masonry.jitter(i, j, key, 7)
                lay(min(a0, a1), max(a0, a1), b0, b1, 0.004, 0.0015 * part.current_rand)
            y += length
            j += 1
    part.current_rand = 0.0


def pilaster(height, detail):
    """A shallow pilaster standing on z = 0 against a wall face at x = 0, projecting +x:
    moulded base, plain shaft, a capital that the consoles or ceiling beams bear on."""
    name = f"AX_pilaster_{height:.2f}_d{detail}"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    w = 0.50
    part.box(0.0, 0.17, -w - 0.07, w + 0.07, 0.0, 0.16, "marble_white", skip="x")
    part.box(0.0, 0.14, -w - 0.04, w + 0.04, 0.16, 0.26, "marble_white", skip="x")
    part.box(0.0, 0.12, -w, w, 0.26, height - 0.34, "limestone_ashlar", skip="xz")
    if detail:
        part.box(0.0, 0.135, -w - 0.015, w + 0.015, height - 0.42, height - 0.36, "marble_white", skip="x")
    part.box(0.0, 0.15, -w - 0.03, w + 0.03, height - 0.34, height - 0.16, "marble_white", skip="x")
    part.box(0.0, 0.20, -w - 0.08, w + 0.08, height - 0.16, height, "marble_white", skip="x")
    return part.mesh(name)


def niche_frame(width, height, sill, detail):
    """The frame of one storey of roll cupboards, against a wall face at x = 0, projecting +x,
    centred on y = 0, from the recess sill (z = 0) to its head: a fascia and a bead on each
    jamb, and on the upper storeys a sill nosing (the ground storey sits on the dado crown)."""
    name = f"AX_niche_frame_{width:.2f}_{height:.2f}_{int(sill)}_d{detail}"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    half = width / 2
    for s in (-1, 1):
        part.box(0.0, 0.035, s * half, s * (half + 0.17), 0.0, height, "marble_white", skip="x")
        if detail:
            part.box(0.0, 0.06, s * half, s * (half + 0.045), 0.0, height, "marble_white", skip="x")
    if sill:
        part.box(0.0, 0.07, -half - 0.20, half + 0.20, -0.10, 0.0, "marble_white", skip="x")
    return part.mesh(name)


def console(detail, deep):
    """A stone console for a gallery, against a wall face at x = 0, top at z = 0, with the cedar
    beam it carries (z 0 to BEAM, out to the gallery edge)."""
    name = f"AX_console_{deep:.2f}_d{detail}"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    fr = frame((0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))   # normal -y
    reach, foot = 1.45, 0.28
    steps = 10 if detail else 4
    curve = []
    for i in range(steps + 1):
        t = i / steps
        s = t * t * (3 - 2 * t)
        curve.append((foot + (reach - foot) * s, -CONSOLE + CONSOLE * t))
    outline = [(0.0, -CONSOLE)] + curve + [(0.0, 0.0)]
    # outline runs bottom -> out along the curve -> top -> back to the wall: counter-clockwise in (x, z)
    part.prism(fr, outline, -0.32, 0.32, "marble_white")
    part.box(reach - 0.06, reach + 0.04, -0.36, 0.36, -0.08, 0.0, "marble_white")   # abacus
    # volute rolls: a large one under the front of the abacus, a small one at the foot
    seg = 20 if detail else 10
    part.cylinder((reach - 0.22, -0.34, -0.30), (reach - 0.22, 0.34, -0.30), 0.21, "marble_white", segments=seg)
    part.cylinder((foot - 0.02, -0.33, -CONSOLE + 0.13), (foot - 0.02, 0.33, -CONSOLE + 0.13), 0.12,
                  "marble_white", segments=seg)
    part.box(0.0, deep, -0.17, 0.17, 0.0, BEAM, "cedar", skip="x")
    return part.mesh(name)


# --------------------------------------------------------------------------------------
# Galleries: balustrades
# --------------------------------------------------------------------------------------
def galleries(ctx, coll, g):
    panel_len = g.bay / 4
    panel = balustrade_panel(panel_len, ctx.detail)
    post = balustrade_post()
    count = round(g.L / panel_len)
    edge = g.inner - g.deep + 0.15
    gaps = stair_gaps(g, panel_len, count)
    for side in (-1, 1):
        for level in g.levels:
            for i in range(count):
                if (level, i) in gaps:
                    continue
                lib.add(f"balustrade_{side:+d}_{level:.0f}_{i:03d}", panel, coll,
                        loc=(side * edge, i * panel_len, level + 0.10))
            lib.add(f"balustrade_post_{side:+d}_{level:.0f}", post, coll, loc=(side * edge, g.L, level + 0.10))


BALUSTRADE = 0.95   # above the kerb; with the 0.10 kerb the rail stands 1.05 above the deck


def balustrade_post():
    name = "AX_balustrade_post"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    part.box(-0.07, 0.07, -0.07, 0.07, 0.0, BALUSTRADE + 0.04, "wood_dark")
    return part.mesh(name)


def balustrade_panel(length, detail):
    """One bay-quarter of gallery balustrade along +y from y = 0: a post, top and bottom rails
    in dark timber and a bronze lattice of lozenges between them."""
    name = f"AX_balustrade_{length:.2f}_d{detail}"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    h = BALUSTRADE
    part.box(-0.07, 0.07, -0.07, 0.07, 0.0, h + 0.04, "wood_dark")            # post
    if detail:
        part.box(-0.085, 0.085, -0.085, 0.085, h + 0.04, h + 0.075, "wood_dark")   # cap
        part.box(-0.05, 0.05, -0.05, 0.05, h + 0.075, h + 0.10, "wood_dark")
        # hand rail: a rounded section, swept along the panel
        yz = frame((0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))       # normal -y: e = -y
        rail = [(-0.06, h - 0.10), (0.06, h - 0.10), (0.06, h - 0.07), (0.075, h - 0.055), (0.075, h - 0.03),
                (0.055, h - 0.006), (0.0, h + 0.004), (-0.055, h - 0.006), (-0.075, h - 0.03),
                (-0.075, h - 0.055), (-0.06, h - 0.07)]
        part.prism(yz, rail, -(length - 0.07), -0.07 + 0.0, "wood_dark", smooth=True)
    else:
        part.box(-0.075, 0.075, 0.07, length - 0.07, h - 0.10, h, "wood_dark")    # hand rail
    part.box(-0.05, 0.05, 0.07, length - 0.07, 0.0, 0.08, "wood_dark")        # bottom rail
    y0, y1, z0, z1 = 0.07, length - 0.07, 0.08, h - 0.10
    spacing = 0.27 if detail else 0.42
    width = 0.03
    for direction in (1, -1):
        # lines z = z0 + direction*(y - y0) + c, clipped to the panel
        span = (y1 - y0) + (z1 - z0)
        c = -span
        step = spacing * math.sqrt(2)
        while c < span:
            pts = []
            for y in (y0, y1):
                z = z0 + c + direction * (y - y0) if direction > 0 else z1 + c - (y - y0)
                pts.append((y, z))
            # clip the segment to the rectangle
            (ya, za), (yb, zb) = pts
            lo, hi = 0.0, 1.0
            for p, q in ((za - z0, zb - za), (z1 - za, -(zb - za))):
                if abs(q) < 1e-9:
                    if p < 0:
                        lo, hi = 1.0, 0.0
                    continue
                r = -p / q
                if q > 0:
                    lo = max(lo, r)
                else:
                    hi = min(hi, r)
            if hi - lo > 0.05:
                pa = (0.0, ya + (yb - ya) * lo, za + (zb - za) * lo)
                pb = (0.0, ya + (yb - ya) * hi, za + (zb - za) * hi)
                square_bar(part, pa, pb, width, width, (1.0, 0.0, 0.0), "bronze")
            c += step
    return part.mesh(name)


# --------------------------------------------------------------------------------------
# Stairs: a timber stair tower at each end of each aisle
# --------------------------------------------------------------------------------------
STAIR_WIDTH = 1.30
STAIR_TREAD = 0.25


def stair_gaps(g, panel_len, count):
    """(gallery level, balustrade panel) left open where a stair lands, at both ends."""
    first, second = g.levels
    low = 0                                     # the landing of the first flight
    high = round(stair_reach(g) / panel_len)    # the bridge onto the upper gallery
    return {(first, low), (first, count - 1 - low), (second, high), (second, count - 1 - high)}


def stair_reach(g):
    """y of the upper landing's near edge: the second flight's run past the lower landing."""
    panel = g.bay / 4
    run = (g.levels[1] - g.levels[0]) / 0.206 * STAIR_TREAD
    return panel * math.ceil((panel + run) / panel) - panel


def stairs(ctx, coll, g):
    """Two straight flights side by side in the end bay of each aisle: floor to the first
    gallery along the gallery edge, then the first gallery to the second beside it, landing on
    a bridge back to the upper gallery. Built for the right aisle at the door end (local x
    from -2.7 to 0 at the gallery edge, y from the end wall) and mirrored. Our design, after
    the timber stairs that served the upper storeys of Hellenistic stoas (analogy)."""
    mesh = stair_mesh(g, ctx.detail)
    edge = g.inner - g.deep
    for sx in (-1, 1):
        for sy in (1, -1):
            lib.add(f"stair_{sx:+d}_{sy:+d}", mesh, coll, loc=(sx * edge, 0.0 if sy > 0 else g.L, 0.0),
                    scale=(sx, sy, 1.0))


def stair_mesh(g, detail):
    name = f"AX_stairs_d{detail}"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    panel = g.bay / 4
    first, second = g.levels
    w = STAIR_WIDTH
    a0, a1 = -w, 0.0                    # first flight, along the gallery edge
    b0, b1 = -2 * w - 0.1, -w - 0.1     # second flight, beside it
    land_lo = panel                     # the lower landing: y 0 .. one balustrade panel
    up_y0 = stair_reach(g)              # the bridge onto the upper gallery
    up_y1 = up_y0 + panel

    def flight(x0, x1, y_start, z_start, y_end, z_end):
        n = max(2, round(abs(z_end - z_start) / 0.205))
        rise = (z_end - z_start) / n
        run = (y_end - y_start) / (n - 1)
        for i in range(1, n):
            z = z_start + i * rise
            ya = y_start + (i - 1) * run
            part.box(x0 + 0.06, x1 - 0.06, ya, ya + run * 1.15, z - 0.05, z, "cedar")
        for xs in (x0, x1 - 0.07):
            p0 = (xs + 0.035, y_start - run * 0.5, z_start - 0.12 + rise * 0.5)
            p1 = (xs + 0.035, y_end + run * 0.6, z_end - 0.12)
            square_bar(part, p0, p1, 0.07, 0.34, (1.0, 0.0, 0.0), "cedar")

    # flight 1: floor to the first gallery, climbing towards the end wall
    run1 = (first / 0.2) * STAIR_TREAD
    flight(a0, a1, land_lo + run1, 0.0, land_lo, first)
    # flight 2: first gallery to the second, climbing away from the end wall
    flight(b0, b1, land_lo, first, up_y0, second)
    # landings
    part.box(b0, a1, 0.0, land_lo, first - 0.16, first, "cedar")
    part.box(b0, a1, up_y0, up_y1, second - 0.16, second, "cedar")
    part.box(b0, a1, up_y1 - 0.2, up_y1, second - 0.46, second - 0.16, "cedar")   # bridge beam
    # posts down to the floor
    for y in (0.14, land_lo - 0.14):
        part.box(b0, b0 + 0.24, y - 0.12, y + 0.12, -0.004, first - 0.16, "wood_dark")
    for y in (up_y0 + 0.1, up_y1 - 0.1):           # outside the second flight's footprint
        part.box(b0 - 0.24, b0, y - 0.12, y + 0.12, -0.004, second - 0.16, "wood_dark")
    # rails on the open sides
    rail = 0.95
    square_bar(part, (b0 + 0.05, land_lo, first + rail), (b0 + 0.05, up_y0, second + rail), 0.07, 0.09,
             (1.0, 0.0, 0.0), "wood_dark")
    for y, z0 in ((land_lo, first), (up_y0, second)):
        part.box(b0, b0 + 0.1, y - 0.05, y + 0.05, z0, z0 + rail + 0.05, "wood_dark")
    part.box(b0, b0 + 0.08, 0.0, land_lo, first + rail - 0.08, first + rail, "wood_dark")
    part.box(b0, b0 + 0.08, up_y0, up_y1, second + rail - 0.08, second + rail, "wood_dark")
    part.box(b0, a1, up_y1 - 0.08, up_y1, second + rail - 0.08, second + rail, "wood_dark")
    part.box(b1 + 0.05, a1, up_y0, up_y0 + 0.08, second + rail - 0.08, second + rail, "wood_dark")
    for x in (b0 + 0.05, a1 - 0.05):
        part.box(x - 0.05, x + 0.05, up_y1 - 0.1, up_y1, second, second + rail, "wood_dark")
    return part.mesh(name)


# --------------------------------------------------------------------------------------
# Ceilings
# --------------------------------------------------------------------------------------
def nave_ceiling(ctx, coll, g):
    hall = D.hall
    clear = hall.ceiling.clear_height
    top = g.top
    module = hall.ceiling.coffer_module
    wall = g.nave - g.pier                         # inner face of the clerestory wall (7.2)
    span = 2 * wall
    cols = max(1, math.floor((span - 0.6) / module))
    plate = (span - cols * module) / 2                # wall plates take up what the module leaves
    beam_w = 0.90
    # the closing deck over the clerestory wall tops: this is the seal against the sky
    deck = Part("nave_deck")
    deck.box(-g.gable, g.gable, -g.t, g.L + g.t, top, top + 0.4, "cedar")
    # wall plates along the clerestory walls, moulded
    for s in (-1, 1):
        x0 = s * wall
        deck.box(x0, x0 - s * plate, 0.0, g.L, top - 1.0, top, "cedar")
        deck.box(x0, x0 - s * (plate + 0.08), 0.0, g.L, top - 1.0, top - 0.88, "cedar")
    lib.add("nave_deck", deck.mesh(), coll)

    beam = ceiling.great_beam(span + 1.0, beam_w, top - clear, ctx.detail)
    for k in range(0, g.bays + 1):
        lib.add(f"great_beam_{k:02d}", beam, coll, loc=(0.0, k * g.bay, clear))

    # coffers: 5 across on the module between the wall plates, 2 along between great beams
    wx = module
    clear_bay = g.bay - beam_w
    wy = clear_bay / 2
    depth = 0.72
    # two coffers whose panel planks run across each other, alternating like a chequer, so
    # the grain changes direction from panel to panel
    cells = (ceiling.coffer(wx, wy, depth, 0.30, ctx.detail), ceiling.coffer(wy, wx, depth, 0.30, ctx.detail))
    soffit = top - depth - 0.05
    for k in range(g.bays):
        for r in range(2):
            y = k * g.bay + beam_w / 2 + wy * (r + 0.5)
            for c in range(cols):
                x = -wall + plate + wx * (c + 0.5)
                turn = (2 * k + r + c) % 2
                lib.add(f"coffer_{k:02d}_{r}_{c}", cells[turn], coll, loc=(x, y, soffit),
                        rot=(0.0, 0.0, math.pi / 2 * turn))


def aisle_ceilings(ctx, coll, g):
    clear = D.hall.aisle.clear_height
    reach = g.nave + 0.4                    # boards and beams run into the back of the entablature
    length = g.inner + 0.1 - reach
    beam = ceiling.aisle_beam(length, 0.40, AISLE_BEAM, ctx.detail)
    step = g.bay / 2
    for side in (-1, 1):
        rot = (0.0, 0.0, math.pi) if side > 0 else (0.0, 0.0, 0.0)
        for k in range(round(g.L / step) + 1):
            lib.add(f"aisle_beam_{side:+d}_{k:03d}", beam, coll,
                    loc=(side * (g.inner + 0.1), k * step, clear), rot=rot)
        boards = Part(f"aisle_boards_{side:+d}", mirror_x=side > 0)
        boards.box(-g.inner - 0.1, -reach, 0.0, g.L, clear + AISLE_BEAM, clear + AISLE_BEAM + AISLE_BOARDS, "cedar")
        lib.add(f"aisle_boards_{side:+d}", boards.mesh(), coll)


# --------------------------------------------------------------------------------------
# End walls
# --------------------------------------------------------------------------------------
def end_outline(g, x0, x1, z0):
    """Counter-clockwise outline (x, z) of an end wall between x0 < x1, from z0 up to the
    roofs: the aisle roofs outside the gable, the nave roof within it."""
    def top(x):
        ax = abs(x)
        if ax >= g.gable:
            return aisle_roof_under(g, min(ax, g.outer))
        return nave_roof_under(g, ax)

    pts = [(x0, z0), (x1, z0)]
    xs = sorted({x for x in (x1, g.gable, 0.0, -g.gable, x0) if x0 <= x <= x1}, reverse=True)
    for x in xs:
        ax = abs(x)
        if abs(ax - g.gable) < 1e-6:
            lo, hi = aisle_roof_under(g, g.gable), nave_roof_under(g, g.gable)
            pts += [(x, lo), (x, hi)] if x > 0 else [(x, hi), (x, lo)]
        else:
            pts.append((x, top(x)))
    # drop duplicates
    clean = []
    for p in pts:
        if not clean or abs(p[0] - clean[-1][0]) > 1e-6 or abs(p[1] - clean[-1][1]) > 1e-6:
            clean.append(p)
    return clean


def eased(points, r=0.006):
    """A profile or outline with its corners eased by r: every inner point becomes two, r back
    along each edge, so no marble arris is razor sharp. The end points stay (they lie on the wall)."""
    out = [points[0]]
    for (ax, ay), (bx, by), (cx, cy) in zip(points, points[1:], points[2:]):
        la, lc = math.hypot(ax - bx, ay - by), math.hypot(cx - bx, cy - by)
        if min(la, lc) < 3 * r:
            out.append((bx, by))
            continue
        out += [(bx + (ax - bx) * r / la, by + (ay - by) * r / la), (bx + (cx - bx) * r / lc, by + (cy - by) * r / lc)]
    out.append(points[-1])
    return out


def square_bar(part, p0, p1, width, depth, side, material):
    """A straight bar of rectangular section from p0 to p1, `width` across `side` and `depth`
    along side x direction. Like masonry's Part.bar, whose boxes come out inside out."""
    p0, p1, side = Vector(p0), Vector(p1), Vector(side)
    d = (p1 - p0).normalized()
    up = side.cross(d).normalized()
    w, h = side * (width / 2), up * (depth / 2)
    part.quadbox([p0 - w - h, p0 + w - h, p1 + w - h, p1 - w - h,
                  p0 - w + h, p0 + w + h, p1 + w + h, p1 - w + h], material)


def shaft(part, p0, p1, r0, r1, material, segments):
    """A capped round shaft from p0 (radius r0) to p1 (radius r1), smooth shaded."""
    p0, p1 = Vector(p0), Vector(p1)
    axis = (p1 - p0).normalized()
    side = axis.orthogonal().normalized()
    up = axis.cross(side).normalized()
    a, b = [part.verts([c + (side * math.cos(2 * math.pi * k / segments) +
                             up * math.sin(2 * math.pi * k / segments)) * r for k in range(segments)])
            for c, r in ((p0, r0), (p1, r1))]
    for k in range(segments):
        j = (k + 1) % segments
        part.face([a[k], a[j], b[j], b[k]], material, smooth=True)
    part.face(a[::-1], material)
    part.face(b, material)


def prism_y(part, outline, y0, y1, material):
    """Extrude an (x, z) outline, counter-clockwise seen from -y, from y0 to y1."""
    fr = frame((0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))      # normal -y
    part.prism(fr, outline, -y1, -y0, material)


def end_walls(ctx, coll, g):
    hall = D.hall
    door_w, door_h = hall.entrance.door_width / 2, hall.entrance.door_height
    rv = far_reveal(g)
    win, sill, head = rv.xi, rv.z0i, rv.z1i          # the far wall is cut at the splayed inner opening
    z0 = -0.006
    part = Part("end_walls")
    # entrance wall, y from -t to 0
    prism_y(part, end_outline(g, -g.outer, -door_w, z0), -g.t, 0.0, "limestone_ashlar")
    prism_y(part, end_outline(g, door_w, g.outer, z0), -g.t, 0.0, "limestone_ashlar")
    prism_y(part, end_outline(g, -door_w, door_w, door_h), -g.t, 0.0, "limestone_ashlar")
    if ctx.detail >= 1:
        # the porch face in real coursed ashlar, as the aisle walls are near the door: each block
        # its own tone, V joints, lengths scattered so the courses do not repeat. It stands 16 mm
        # proud of the core (the two faces never fight), runs between the approach team's antae
        # (x = +/-corner_axis) up to the porch ceiling's deck, and stops under the door frame.
        col, ent, ashlar = hall.column, hall.entablature, D.kit.ashlar
        reach_x, top = D.approach.porch.corner_axis, col.height + ent.architrave + ent.frieze + 0.75
        hole, hole_top = door_w + 0.9, door_h + 1.0            # inside the frame's outer edge (1.10 m)
        fr = frame((0.0, -g.t - 0.016, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))     # normal -y, to the porch
        for a0, a1, b0, b1 in ((-reach_x, -hole, 0.0, top), (hole, reach_x, 0.0, top), (-hole, hole, hole_top, top)):
            masonry.ashlar(part, fr, a0, a1, b0, b1, "limestone_ashlar", course=ashlar.course_height,
                           block=ashlar.block_length, bevel=ashlar.bevel, base=0.0, vary=0.3, key=7)
    # far wall, y from L to L + t
    prism_y(part, end_outline(g, -g.outer, -win, z0), g.L, g.L + g.t, "limestone_ashlar")
    prism_y(part, end_outline(g, win, g.outer, z0), g.L, g.L + g.t, "limestone_ashlar")
    prism_y(part, [(-win, z0), (win, z0), (win, sill), (-win, sill)], g.L, g.L + g.t, "limestone_ashlar")
    prism_y(part, end_outline(g, -win, win, head), g.L, g.L + g.t, "limestone_ashlar")
    lib.add("end_walls", part.mesh(), coll)


# --------------------------------------------------------------------------------------
# The great door
# --------------------------------------------------------------------------------------
def door(ctx, coll, g):
    hall = D.hall
    w, h = hall.entrance.door_width / 2, hall.entrance.door_height
    taper = 0.15                         # Greek door jambs lean in (Erechtheion north door)
    part = Part("door_frame")
    outside = frame((0.0, -g.t, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))   # normal -y, out to the porch
    path = [(-w, 0.0), (-w + taper, h), (w - taper, h), (w, 0.0)]
    profile = eased([(-0.03, 0.0), (-0.03, 0.16), (0.30, 0.16), (0.30, 0.19), (0.62, 0.19), (0.62, 0.22),
                     (0.90, 0.22), (0.93, 0.26), (0.98, 0.30), (1.04, 0.30), (1.08, 0.25), (1.10, 0.20),
                     (1.10, 0.0), (-0.03, 0.0)])
    part.sweep(outside, path, profile, "marble_white")
    frame_top = h + 1.10
    # consoles (ancones) flanking the top of the frame, carrying the hood
    cw, ch = 0.55, 2.6
    for s in (-1, 1):
        xc = s * (w - taper + 1.10 + cw / 2 + 0.02)
        side = frame((0.0, -g.t, 0.0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0))  # (e, z), normal -x
        steps = 8 if ctx.detail else 4
        curve = []
        for i in range(steps + 1):
            t = i / steps
            sm = t * t * (3 - 2 * t)
            curve.append((0.30 + 0.32 * sm + 0.05 * math.sin(t * math.pi * 2), frame_top + 0.6 - ch + ch * t))
        outline = [(0.0, frame_top + 0.6 - ch)] + curve + [(0.0, frame_top + 0.6)]
        part.prism(side, eased(outline), -(xc + cw / 2), -(xc - cw / 2), "marble_white")
    # frieze and hood cornice over the consoles
    hood_w = w - taper + 1.10 + cw + 0.35
    side = frame((0.0, -g.t, 0.0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0))
    part.prism(side, eased([(0.0, frame_top), (0.26, frame_top), (0.26, frame_top + 0.6), (0.0, frame_top + 0.6)]),
               -(hood_w - 0.3), hood_w - 0.3, "marble_white")
    zc = frame_top + 0.6
    cornice = [(0.0, zc), (0.30, zc), (0.30, zc + 0.10), (0.40, zc + 0.18), (0.50, zc + 0.26), (0.84, zc + 0.26),
               (0.84, zc + 0.52), (0.89, zc + 0.58), (0.93, zc + 0.68), (0.95, zc + 0.80), (0.0, zc + 0.80)]
    part.prism(side, eased(cornice), -hood_w, hood_w, "marble_white")
    # reveal linings, inside the opening
    part.box(-w, -w + 0.03, -g.t, 0.0, 0.0, h, "marble_white", skip="x")
    part.box(w - 0.03, w, -g.t, 0.0, 0.0, h, "marble_white", skip="X")
    part.box(-w, w, -g.t, 0.0, h - 0.03, h, "marble_white", skip="Z")
    # a plain frame on the inner face
    inside = frame((0.0, 0.0, 0.0), (-1.0, 0.0, 0.0), (0.0, 0.0, 1.0))      # normal +y, into the hall
    part.sweep(inside, [(-w, 0.0), (-w, h), (w, h), (w, 0.0)],
               [(-0.03, 0.0), (-0.03, 0.10), (0.55, 0.10), (0.60, 0.05), (0.60, 0.0)], "marble_white")
    lib.add("door_frame", part.mesh(), coll)
    # the leaves are the approach team's (spaces/approach.py): pivot stiles at x = +/-2.97, y = 0.30


# --------------------------------------------------------------------------------------
# The far wall: great opening with its grille, deep reveal, and the shrine
# --------------------------------------------------------------------------------------
def far_reveal(g):
    """The far window's reveal. The clear opening of dimensions.json (9 x 18 m) is kept at the
    back, where the grille sits; from there to the hall the reveal splays FAR_SPLAY each way,
    so seen down the nave its linings show as a frame of light round the lattice."""
    far = D.hall.far_end
    w = far.window_width / 2
    return G(xg=w, z0g=far.window_sill, z1g=far.window_head,                  # at the grille
              xi=w + FAR_SPLAY, z0i=far.window_sill - FAR_SPLAY, z1i=far.window_head + FAR_SPLAY,
              ys=g.L + g.t - 0.55)                                          # where the splay ends


def far_opening(ctx, coll, g):
    rv = far_reveal(g)
    part = Part("far_opening")
    # the splayed linings, mitred at the corners, from the hall face back to the grille
    L, yo = g.L, g.L + g.t
    bl, br = (-rv.xi, L, rv.z0i), (rv.xi, L, rv.z0i)
    tr, tl = (rv.xi, L, rv.z1i), (-rv.xi, L, rv.z1i)
    blg, brg = (-rv.xg, rv.ys, rv.z0g), (rv.xg, rv.ys, rv.z0g)
    trg, tlg = (rv.xg, rv.ys, rv.z1g), (-rv.xg, rv.ys, rv.z1g)
    for k, quad in enumerate(((bl, blg, tlg, tl), (br, tr, trg, brg), (bl, br, brg, blg), (tl, tlg, trg, tr))):
        part.current_rand = (0.21, 0.43, 0.67, 0.89)[k]                       # a slab of its own
        part.poly(quad, "marble_white")
    part.current_rand = 0.0
    # behind the splay, round the grille, the wall closes in to the clear opening
    part.box(-rv.xi, -rv.xg, rv.ys, yo, rv.z0i, rv.z1i, "marble_white", skip="x")
    part.box(rv.xg, rv.xi, rv.ys, yo, rv.z0i, rv.z1i, "marble_white", skip="X")
    part.box(-rv.xg, rv.xg, rv.ys, yo, rv.z0i, rv.z0g, "marble_white", skip="z")
    part.box(-rv.xg, rv.xg, rv.ys, yo, rv.z1g, rv.z1i, "marble_white", skip="Z")
    # an architrave of three fasciae round the inner opening, on the hall face
    w, z0, z1 = rv.xi, rv.z0i, rv.z1i
    inside = frame((0.0, g.L, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))      # normal -y, into the hall
    path = [(-w, z0), (-w, z1), (w, z1), (w, z0)]
    profile = eased([(-0.03, 0.0), (-0.03, 0.45), (0.25, 0.45), (0.25, 0.36), (0.48, 0.36), (0.48, 0.27),
                     (0.70, 0.27), (0.70, 0.0)])            # outer edge 5.95 m off the axis, clear of the cornice
    part.sweep(inside, path, profile, "marble_white", closed=True)
    # a hood over the frame: frieze band and cornice, projecting into the hall
    top = z1 + profile[-1][0]
    span = w + profile[-1][0] + 0.45
    hood = frame((0.0, g.L, 0.0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0))     # (e, z), normal -x
    part.prism(hood, eased([(0.0, top), (0.40, top), (0.40, top + 0.55), (0.0, top + 0.55)]), -span + 0.3, span - 0.3,
               "marble_white")
    zc = top + 0.55
    part.prism(hood, eased([(0.0, zc), (0.45, zc), (0.45, zc + 0.08), (0.58, zc + 0.16), (0.70, zc + 0.22),
                             (1.00, zc + 0.22), (1.00, zc + 0.46), (1.05, zc + 0.52), (1.08, zc + 0.62), (0.0, zc + 0.62)]),
               -span, span, "marble_white")
    lib.add("far_frame", part.mesh(), coll)

    # the grille, set near the outer face at the back of the reveal: a bronze lattice held in a
    # heavy frame of two posts and a mid rail, so the opening reads as three tall bays (as the
    # Erechtheion's west front was screened between its columns; analogy), not as the small
    # panes of a sash window. Every panel is square-ish cells with a lozenge linking the
    # midpoints of their sides, about 20 % open. From the door, 160 m away, the cells blur into
    # one light; the 0.5 m posts and rail (4 px in S5 at 1920) still read, so the far window
    # reads as a framed grille, not a lit screen. Analogy: Roman bronze transennae.
    grille = Part("far_grille")
    metal = "bronze_patina"
    w, z0, z1 = rv.xg, rv.z0g, rv.z1g
    y0, y1 = g.L + g.t - 0.45, g.L + g.t - 0.18
    border, heavy, bar, thin = 0.40, 0.50, 0.22, 0.09
    cols, rows, bays, tiers = 12, 24, 3, 2
    xs = [-w + border + i * (2 * w - 2 * border) / cols for i in range(cols + 1)]
    zs = [z0 + border + i * (z1 - z0 - 2 * border) / rows for i in range(rows + 1)]

    def half(i, n, parts):                    # half the width of grid line i (the outermost lie on the border)
        return 0.0 if i in (0, n) else heavy / 2 if i % (n // parts) == 0 else bar / 2

    # the border frame, then the grid bars; the posts and rails stand 0.1 m proud of the lattice
    grille.box(-w, w, y0 - 0.10, y1, z0, z0 + border, metal)
    grille.box(-w, w, y0 - 0.10, y1, z1 - border, z1, metal)
    grille.box(-w, -w + border, y0 - 0.10, y1, z0 + border, z1 - border, metal)
    grille.box(w - border, w, y0 - 0.10, y1, z0 + border, z1 - border, metal)
    for i in range(1, cols):
        h = half(i, cols, bays)
        grille.box(xs[i] - h, xs[i] + h, y0 - (0.10 if h > bar else 0.0), y1, z0 + border, z1 - border, metal)
    for i in range(1, rows):
        h = half(i, rows, tiers)
        grille.box(-w + border, w - border, y0 - (0.10 if h > bar else 0.0), y1, zs[i] - h, zs[i] + h, metal)
    ym = (y0 + y1) / 2
    for c in range(cols):
        a0, a1 = xs[c] + half(c, cols, bays), xs[c + 1] - half(c + 1, cols, bays)
        for r in range(rows):
            b0, b1 = zs[r] + half(r, rows, tiers), zs[r + 1] - half(r + 1, rows, tiers)
            ac, bc = (a0 + a1) / 2, (b0 + b1) / 2
            mids = [(ac, b0), (a1, bc), (ac, b1), (a0, bc)]
            for k in range(4):
                (pa, pb), (qa, qb) = mids[k], mids[(k + 1) % 4]
                da, db = qa - pa, qb - pb
                n = (da * da + db * db) ** 0.5
                ext = thin / 2 / n            # run each bar a little into the grid bars
                square_bar(grille, (pa - da * ext, ym, pb - db * ext), (qa + da * ext, ym, qb + db * ext), thin,
                           (y1 - y0) * 0.6, (-db / n, 0.0, da / n), metal)
    lib.add("far_grille", grille.mesh(), coll)


def shrine(ctx, coll, g):
    """The shrine of the Muses across the nave at the far end: a stepped podium, nine plinths
    for statues (the statues are not modelled) and an altar. Our design."""
    depth = D.hall.far_end.shrine_depth
    half = g.nave - 1.6                       # clear of the column plinths
    front = g.L - depth
    rise, tread, steps = 0.30, 0.45, 5
    part = Part("shrine")
    for i in range(steps):
        part.box(-half + 0.0, half, front + i * tread, g.L + 0.1, -0.004 + i * rise, (i + 1) * rise, "marble_white")
    deck = steps * rise
    # nine plinths along the back
    y_plinth = g.L - 3.3                      # leaves the naiskos about a metre clear of the wall
    pitch = 2 * (half - 0.7) / 8
    for i in range(9):
        x = -(half - 0.7) + i * pitch
        y = y_plinth
        part.box(x - 0.62, x + 0.62, y - 0.62, y + 0.62, deck, deck + 0.22, "marble_white")
        part.box(x - 0.52, x + 0.52, y - 0.52, y + 0.52, deck + 0.22, deck + 1.42, "alabaster")
        part.box(x - 0.60, x + 0.60, y - 0.60, y + 0.60, deck + 1.42, deck + 1.62, "marble_white")
    # the altar, with bolsters
    ya = front + steps * tread + 2.6
    part.box(-1.55, 1.55, ya - 0.95, ya + 0.95, deck, deck + 0.25, "marble_white")
    part.box(-1.30, 1.30, ya - 0.72, ya + 0.72, deck + 0.25, deck + 1.10, "marble_white")
    part.box(-1.45, 1.45, ya - 0.86, ya + 0.86, deck + 1.10, deck + 1.30, "marble_white")
    for s in (-1, 1):
        square_bar(part, (s * 1.20, ya - 0.86, deck + 1.50), (s * 1.20, ya + 0.86, deck + 1.50), 0.40, 0.40,
                 (1.0, 0.0, 0.0), "marble_white")

    # the naiskos: a free-standing canopy on four Ionic columns over the three middle plinths,
    # one bay wide, with a gabled roof and a pediment at each end. It stands clear of the far
    # wall and below the window frame, so the light from the lattice falls behind and over it
    # and the haze glows around it. Analogy: the naiskos in the adyton of the Didymaion; the
    # form and size are ours.
    r, hc = 0.40, 6.4
    xc = 1.5 * pitch
    yf, yb = y_plinth - 1.3, y_plinth + 1.3
    column = shrine_column(hc, r, ctx.detail)
    for x in (-xc, xc):
        for y in (yf, yb):
            lib.add(f"shrine_column_{'LR'[x > 0]}{'FB'[y > yf]}", column, coll, loc=(x, y, deck))
    top = deck + hc
    xo, y0e, y1e = xc + r + 0.12, yf - r - 0.12, yb + r + 0.12
    for a0, a1, b0, b1 in ((-xo, xo, y0e, y0e + 0.8), (-xo, xo, y1e - 0.8, y1e),
                           (-xo, -xo + 0.8, y0e + 0.8, y1e - 0.8), (xo - 0.8, xo, y0e + 0.8, y1e - 0.8)):
        part.box(a0, a1, b0, b1, top, top + 0.62, "marble_white")                     # architraves
    part.box(-xo, xo, y0e, y1e, top + 0.62, top + 1.20, "marble_white")              # frieze; its soffit is the ceiling
    part.box(-xo - 0.06, xo + 0.06, y0e - 0.06, y1e + 0.06, top + 0.62, top + 0.70, "marble_white")  # crown of the architrave
    part.box(-xo - 0.25, xo + 0.25, y0e - 0.25, y1e + 0.25, top + 1.20, top + 1.50, "marble_white")  # cornice
    z0 = top + 1.50
    span = xo + 0.25
    rise = span * math.tan(math.radians(15.0))
    gable = frame((0.0, 0.0, 0.0), (1.0, 0.0, 0.0), (0.0, 0.0, 1.0))                 # (x, z), normal -y
    part.prism(gable, [(-span + 0.1, z0), (span - 0.1, z0), (0.0, z0 + rise - 0.03)],
               -(y1e + 0.10), -(y0e - 0.10), "marble_white")                            # tympana and roof mass
    ym, length = (y0e + y1e) / 2, (y1e - y0e) + 0.80
    slope = math.hypot(span, rise)
    for s in (-1, 1):
        t = Vector((-s * span, 0.0, rise)) / slope                                    # up the slope
        n = Vector((s * rise, 0.0, span)) / slope                                     # out of the roof
        eave = Vector((s * span, ym, z0)) - t * 0.30 + n * 0.13
        ridge = Vector((0.0, ym, z0 + rise)) + t * 0.12 + n * 0.13
        square_bar(part, eave, ridge, 0.26, length, n, "marble_white")                         # roof slabs, raking cornices
        for y in (y0e - 0.40, y1e + 0.40):                                            # corner acroteria
            part.box(s * span - 0.16, s * span + 0.16, y - 0.12, y + 0.12, z0 + 0.10, z0 + 0.52, "marble_white")
    for y in (y0e - 0.40, y1e + 0.40):                                                # ridge acroteria
        part.box(-0.20, 0.20, y - 0.10, y + 0.10, z0 + rise + 0.18, z0 + rise + 0.78, "marble_white")
    lib.add("shrine", part.mesh(), coll)


def shrine_column(height, radius, detail):
    """A small Ionic column for the naiskos, its foot at the origin: Attic base, tapered shaft,
    echinus, volute rolls showing their eyes to the hall (-y), abacus."""
    name = f"AX_shrine_column_{height:.2f}_d{detail}"
    mesh = bpy.data.meshes.get(name)
    if mesh is not None:
        return mesh
    part = Part(name)
    r, m = radius, "marble_white"
    top_r = r * 0.86
    seg = 28 if detail else 14
    part.box(-r - 0.16, r + 0.16, -r - 0.16, r + 0.16, 0.0, 0.14, m)                  # plinth
    part.cylinder((0, 0, 0.14), (0, 0, 0.26), r + 0.13, m, segments=seg)              # torus
    part.cylinder((0, 0, 0.26), (0, 0, 0.34), r + 0.05, m, segments=seg)              # scotia
    part.cylinder((0, 0, 0.34), (0, 0, 0.44), r + 0.10, m, segments=seg)              # torus
    shaft(part, (0, 0, 0.44), (0, 0, height - 0.40), r, top_r, m, seg)
    part.cylinder((0, 0, height - 0.40), (0, 0, height - 0.28), top_r + 0.07, m, segments=seg)   # echinus
    for s in (-1, 1):
        x = s * (top_r + 0.12)
        part.cylinder((x, -r - 0.06, height - 0.27), (x, r + 0.06, height - 0.27), 0.15, m,
                      segments=max(10, seg // 2))                                     # volutes
    part.box(-top_r - 0.14, top_r + 0.14, -r - 0.02, r + 0.02, height - 0.27, height - 0.12, m)  # canalis
    part.box(-r - 0.18, r + 0.18, -r - 0.18, r + 0.18, height - 0.12, height, m)      # abacus
    return part.mesh(name)


# --------------------------------------------------------------------------------------
# Roofs and exterior
# --------------------------------------------------------------------------------------
def roofs(ctx, coll, g):
    part = Part("roofs")
    y0, y1 = -g.t, g.L + g.t + 0.8
    # nave roof slab
    ridge_under = nave_roof_under(g, 0.0)
    th = NAVE_ROOF_THICK
    ne, nu = g.nave_eave, g.nave_under
    outline = [(-ne, nu), (0.0, ridge_under), (ne, nu), (ne, nu + th), (0.0, ridge_under + th), (-ne, nu + th)]
    prism_y(part, outline, y0, y1, "terracotta")
    # aisle roofs
    for s in (-1, 1):
        xa, xb = g.roof_in, g.eave
        za_top = g.roof_top
        zb_top = g.roof_top - (xb - xa) * g.slope_a
        if s < 0:
            outline = [(-xb, zb_top - AISLE_ROOF_THICK), (-xa, za_top - AISLE_ROOF_THICK), (-xa, za_top), (-xb, zb_top)]
        else:
            outline = [(xa, za_top - AISLE_ROOF_THICK), (xb, zb_top - AISLE_ROOF_THICK), (xb, zb_top), (xa, za_top)]
        prism_y(part, outline, y0, y1, "terracotta")
    # cover tiles: ridges running down the slopes
    pitch = 0.66
    count = int((y1 - y0) / pitch)
    for i in range(count):
        y = y0 + (i + 0.5) * pitch
        for s in (-1, 1):
            a = (0.0, y, ridge_under + th)
            b = (s * ne, y, nu + th)
            square_bar(part, a, b, 0.20, 0.16, (0.0, 1.0, 0.0), "terracotta")
            a = (s * (g.roof_in + 0.4), y, g.roof_top - 0.4 * g.slope_a)
            b = (s * g.eave, y, g.roof_top - (g.eave - g.roof_in) * g.slope_a)
            square_bar(part, a, b, 0.20, 0.16, (0.0, 1.0, 0.0), "terracotta")
    square_bar(part, (0.0, y0, ridge_under + th + 0.05), (0.0, y1, ridge_under + th + 0.05), 0.34, 0.30,
             (1.0, 0.0, 0.0), "terracotta")
    lib.add("roofs", part.mesh(), coll)


def exterior(ctx, coll, g):
    """Plain outer faces: a moulded base on the podium and a cornice under the eaves."""
    part = Part("exterior")
    eave_z = aisle_roof_under(g, g.outer) - 0.02
    for s in (-1, 1):
        x = s * g.outer
        part.box(x, x + s * 0.35, -g.t, g.L + g.t, g.ground, g.ground + 0.45, "limestone_rough")
        part.box(x, x + s * 0.22, -g.t, g.L + g.t, g.ground + 0.45, g.ground + 0.62, "limestone_rough")
        part.box(x, x + s * 0.55, -g.t, g.L + g.t, eave_z - 0.55, eave_z, "limestone_ashlar")
        part.box(x, x + s * 0.30, -g.t, g.L + g.t, eave_z - 0.85, eave_z - 0.55, "limestone_ashlar")
    entrance_front(part, g)
    lib.add("exterior", part.mesh(), coll)


def entrance_front(part, g):
    """Cornices on the entrance front, so the gable that rises above the porch roof reads as
    a pediment over the nave: a horizontal cornice at the eaves and two raking cornices, each
    0.55 m in front of the wall. (Lower down the porch roof covers the front.)"""
    face, out = -g.t, 0.55
    nu = g.nave_under
    half = g.nave_eave + 0.1
    part.box(-half, half, face - out, face, nu - 0.62, nu, "marble_white")              # horizontal cornice
    part.box(-half + 0.1, half - 0.1, face - out + 0.12, face, nu - 0.95, nu - 0.62, "marble_white")
    # raking cornices: from 0.2 below the roof's underside to 0.12 above its top, so they
    # hide the end of the roof slab; 0.07 further out than the horizontal one
    rake, width = out + 0.07, 0.62
    ym = face - rake / 2
    for s in (-1, 1):
        a = Vector((s * half, ym, nave_roof_under(g, half)))
        b = Vector((0.0, ym, nave_roof_under(g, 0.0)))
        d = (b - a).normalized()
        n = Vector((s * d.z, 0.0, -s * d.x))                                          # up, off the roof
        off = n * (width / 2 - 0.2)
        square_bar(part, a + off, b + off, width, rake, n, "marble_white")
    apex = nave_roof_under(g, 0.0)                    # a plinth for an acroterion closes the apex
    part.box(-0.45, 0.45, face - rake - 0.08, face, apex - 0.3, apex + 0.75, "marble_white")
