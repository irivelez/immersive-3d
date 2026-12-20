"""Timber roll cupboards for the aisle-wall niches.

Local frame of one cupboard: x runs from the wall face (x = 0) into the recess (x = depth),
y runs along the wall with 0 at the niche centre, z runs up from the niche sill (z = 0).
A face frame stands a little proud of the wall face, within the opening; the shell's marble
jambs frame the opening from outside it.

Analogy: open pigeonhole cupboards (armaria without doors) in wall niches, after the
niche libraries of the Roman period (Celsus at Ephesus, Trajan's library) and the
nidi of Martial (1.117). The grid, the moulding and the joinery details are our invention.
"""
import random

import bmesh

from .. import lib, materials
from ..config import D

NICHE = D.hall.aisle.niche
WIDTH = NICHE.bay_width
HEIGHT = NICHE.tier_height
DEPTH = NICHE.depth

STILE = 0.05          # carcass sides
PLINTH = 0.075        # bottom rail
HEAD = 0.065          # top rail
BACK = 0.022          # back boards
DIVIDER = 0.022       # vertical partitions
SHELF = 0.026         # horizontal boards
PROUD = 0.028         # face frame stands this far in front of the wall face, inside the opening:
                      # the shell frames each opening with marble jambs just outside it (35 to 60 mm proud)
EDGE = 0.002          # nothing of the cupboard reaches past the opening, less this margin

INNER_W = WIDTH - 2 * STILE
INNER_H = HEIGHT - PLINTH - HEAD
COLS = max(1, round((INNER_W + DIVIDER) / (NICHE.cell + DIVIDER)))
ROWS = max(1, round((INNER_H + SHELF) / (NICHE.cell + SHELF)))
CELL_W = (INNER_W - (COLS - 1) * DIVIDER) / COLS
CELL_H = (INNER_H - (ROWS - 1) * SHELF) / ROWS
CELL_DEPTH = DEPTH - BACK - 0.012


def _box(bm, x0, x1, y0, y1, z0, z1, lean_y=0.0, lean_z=0.0):
    """A box; `lean_y` shifts its top in y and `lean_z` lifts its +y end (joinery that is
    not quite true)."""
    def p(x, y, z):
        u = (z - z0) / (z1 - z0) if z1 != z0 else 0.0
        w = (y - y0) / (y1 - y0) if y1 != y0 else 0.0
        return (x, y + lean_y * u, z + lean_z * w)
    v = [bm.verts.new(p(*c)) for c in (
        (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
        (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in f])


def cupboard(seed, detail):
    """One cupboard mesh and the inner rectangles of its pigeonholes.

    Returns (mesh, cells) where cells is a list of (row, col, y0, y1, z0, z1) in the local frame.
    """
    rng = random.Random(seed)
    bm = bmesh.new()
    half = WIDTH / 2

    # carcass
    _box(bm, 0.0, DEPTH - 0.004, -half, -half + STILE, 0.0, HEIGHT)
    _box(bm, 0.0, DEPTH - 0.004, half - STILE, half, 0.0, HEIGHT)
    _box(bm, 0.0, DEPTH - 0.004, -half + STILE, half - STILE, 0.0, PLINTH)
    _box(bm, 0.0, DEPTH - 0.004, -half + STILE, half - STILE, HEIGHT - HEAD, HEIGHT)
    # back boards, a few planks with small gaps
    planks = 6
    for i in range(planks):
        y0 = -half + STILE + i * INNER_W / planks + 0.002
        y1 = -half + STILE + (i + 1) * INNER_W / planks - 0.002
        _box(bm, DEPTH - BACK - 0.004, DEPTH - 0.004 - rng.uniform(0, 0.004), y0, y1, PLINTH, HEIGHT - HEAD)

    # shelves: boards across the full inner width, each a little off true
    shelf_z = []
    z = PLINTH
    for row in range(ROWS - 1):
        z += CELL_H
        zz = z + rng.uniform(-0.004, 0.004)
        thick = SHELF + rng.uniform(-0.002, 0.002)
        front = rng.uniform(0.0, 0.006)
        _box(bm, front, DEPTH - BACK - 0.004, -half + STILE, half - STILE, zz, zz + thick,
             lean_z=rng.uniform(-0.003, 0.003))
        shelf_z.append((zz, zz + thick))
        z += SHELF

    floors = [PLINTH] + [top for _, top in shelf_z]
    ceilings = [bottom for bottom, _ in shelf_z] + [HEIGHT - HEAD]

    cells = []
    for row in range(ROWS):
        z0, z1 = floors[row], ceilings[row]
        edges = [-half + STILE]
        y = -half + STILE
        for col in range(COLS - 1):
            y += CELL_W
            yy = y + rng.uniform(-0.004, 0.004)
            thick = DIVIDER + rng.uniform(-0.002, 0.002)
            front = rng.uniform(0.003, 0.012)
            _box(bm, front, DEPTH - BACK - 0.004, yy, yy + thick, z0, z1,
                 lean_y=rng.uniform(-0.002, 0.002))
            edges += [yy, yy + thick]
            y += DIVIDER
        edges.append(half - STILE)
        for col in range(COLS):
            y0, y1 = edges[2 * col], edges[2 * col + 1]
            cells.append((row, col, y0 + 0.003, y1 - 0.003, z0 + 0.003, z1))

    # face frame: stiles and rails proud of the wall, with a cornice and a base moulding
    f0, f1 = -PROUD, 0.0
    w = half - EDGE
    _box(bm, f0, f1, -w, -half + STILE + 0.012, 0.0, HEIGHT)
    _box(bm, f0, f1, half - STILE - 0.012, w, 0.0, HEIGHT)
    _box(bm, f0, f1, -half + STILE, half - STILE, 0.0, PLINTH + 0.01)
    _box(bm, f0, f1, -half + STILE, half - STILE, HEIGHT - HEAD - 0.012, HEIGHT)
    if detail > 0:
        # cornice: two small steps out (55 mm from the wall face in all, behind the shell's bead);
        # base: one step
        _box(bm, f0 - 0.014, f0, -w, w, HEIGHT - 0.05, HEIGHT - 0.012)
        _box(bm, f0 - 0.027, f0 - 0.014, -w, w, HEIGHT - 0.03, HEIGHT - 0.004)
        _box(bm, f0 - 0.012, f0, -w, w, 0.004, 0.05)
        # a fillet strip along each shelf front: the shelf edges read as worked timber
        for zz, top in shelf_z:
            _box(bm, -0.006, 0.004, -half + STILE, half - STILE, zz - 0.004, top + 0.002)

    if detail > 0:
        try:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.0035, segments=1, affect="EDGES",
                            clamp_overlap=True)
        except Exception as error:  # pragma: no cover - API drift
            print(f"[props] bevel skipped: {error}")
    mesh = lib.finish(bm, f"cupboard_{seed}", materials.get("wood_dark"), smooth_angle=32.0)
    return mesh, cells
