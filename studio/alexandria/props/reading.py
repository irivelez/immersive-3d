"""The reading floor: tables and stools in the aisles and along the nave edges, and what
lies on them; lamp stands; roll boxes and baskets; a dropped roll.

Placed between y = 40 and y = 120 (D-derived bays), leaving the central 8 m of the nave
clear and about 1 m clear at the table ends and in front of the bay-13 ladder for the
figures team. Forms: Greek four-legged table, diphros stool with turned legs, bronze lamp
stand with a terracotta lamp, cylindrical roll box, wicker basket. Sizes not in
dimensions.json are our invention.
"""
import math
import random

import bmesh
from mathutils import Matrix, Vector

from .. import lib, materials
from ..config import D
from .furniture import bevelled, box, cylinder

Y_RANGE = (40.0, 120.0)
NAVE_CLEAR = 4.0           # half of the clear central 8 m
LADDER_CLEAR = (1, 13)     # side and bay of the ladder S7 looks at


def _material(name, fallback):
    """A material by name, or `fallback` while the library does not have the name yet."""
    return materials.get(name if name in materials.names() else fallback)


def _lathe_into(bm, profile, segs, at=(0.0, 0.0, 0.0), caps=(True, True)):
    """Revolve (radius, z) pairs around a vertical axis through `at`, into an open bmesh."""
    ox, oy, oz = at
    rings = []
    for radius, z in profile:
        rings.append([bm.verts.new((ox + radius * math.cos(2 * math.pi * i / segs),
                                    oy + radius * math.sin(2 * math.pi * i / segs), oz + z))
                      for i in range(segs)])
    faces = []
    for low, high in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            faces.append(bm.faces.new((low[i], low[j], high[j], high[i])))
    if caps[0] and profile[0][0] > 1e-5:
        faces.append(bm.faces.new(list(reversed(rings[0]))))
    if caps[1] and profile[-1][0] > 1e-5:
        faces.append(bm.faces.new(rings[-1]))
    return faces


def _finish(bm, name, material_names, smooth=35.0, face_mats=None):
    mesh = lib.finish(bm, name, None, smooth_angle=smooth)
    for m in material_names:
        mesh.materials.append(m)
    if face_mats is not None and len(mesh.polygons):
        mesh.polygons.foreach_set("material_index", face_mats)
    return mesh


# ---------------------------------------------------------------------------------------
# Furniture meshes

def table_mesh(seed, detail, material="wood_oak"):
    """Greek rectangular table: a moulded top on an apron, four legs (turned on odd seeds,
    square and tapering on even ones) joined low by an H of stretchers."""
    rng = random.Random(seed)
    spec = D.kit.table
    L, W, H = spec.length, spec.width, spec.height
    turned = seed % 2 == 1
    segs = 12 if detail > 0 else 6
    bm = bmesh.new()
    top = 0.042
    box(bm, -L / 2, L / 2, -W / 2, W / 2, H - top, H)
    box(bm, -L / 2 + 0.018, L / 2 - 0.018, -W / 2 + 0.018, W / 2 - 0.018, H - top - 0.014, H - top)
    inset, apron = 0.15, 0.085
    for s in (-1, 1):
        box(bm, -L / 2 + inset, L / 2 - inset, s * (W / 2 - inset) - 0.017, s * (W / 2 - inset) + 0.017,
            H - top - apron, H - top - 0.014)
        box(bm, s * (L / 2 - inset) - 0.017, s * (L / 2 - inset) + 0.017, -W / 2 + inset, W / 2 - inset,
            H - top - apron, H - top - 0.014)
    knee = H - top - apron - 0.035
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = sx * (L / 2 - inset), sy * (W / 2 - inset)
            if turned:
                box(bm, cx - 0.042, cx + 0.042, cy - 0.042, cy + 0.042, knee, H - top - 0.014)
                profile = [(0.03, 0.0), (0.037, 0.018), (0.031, 0.045), (0.022, 0.09), (0.025, 0.19),
                           (0.039, 0.29), (0.034, 0.35), (0.022, 0.41), (0.023, 0.5), (0.031, 0.54),
                           (0.036, knee - 0.012), (0.04, knee)]
                _lathe_into(bm, profile, segs, at=(cx, cy, 0.0))
            else:
                box(bm, cx - 0.027, cx + 0.027, cy - 0.027, cy + 0.027, 0.0, H - top - 0.014,
                    taper=(1.55, 1.55))
        box(bm, sx * (L / 2 - inset) - 0.016, sx * (L / 2 - inset) + 0.016, -W / 2 + inset, W / 2 - inset,
            0.13, 0.175)
    box(bm, -L / 2 + inset, L / 2 - inset, -0.017, 0.017, 0.14, 0.18)
    if detail > 0:
        bevelled(bm, 0.0035)
    for v in bm.verts:              # a little wind in the top
        if v.co.z > H - top - 0.001:
            v.co.z += 0.003 * (v.co.x / L) * (v.co.y / W) * rng.uniform(-2, 2)
    return lib.finish(bm, f"table_{seed}_{material}", materials.get(material), smooth_angle=35.0)


def _cushion_into(bm, a, b, z0, rng, fine=True):
    """A stuffed wool cushion, 2a x 2b: puffed in the middle, thin at a rounded seam, corners
    drawn in a little and the top pressed where someone last sat."""
    nx, ny = (12, 10) if fine else (4, 4)
    dent = (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3))
    top = {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            u, v = -1 + 2 * i / nx, -1 + 2 * j / ny
            puff = (1 - u ** 4) * (1 - v ** 4)
            pinch = 1 - 0.06 * (u * v) ** 2
            press = 0.012 * math.exp(-((u - dent[0]) ** 2 + (v - dent[1]) ** 2) * 2.5)
            z = z0 + 0.024 + puff * (0.036 - press) + rng.uniform(-0.0015, 0.0015) * puff
            top[i, j] = bm.verts.new((a * u * pinch, b * v * pinch, z))
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((top[i, j], top[i + 1, j], top[i + 1, j + 1], top[i, j + 1]))
    ring = ([top[i, 0] for i in range(nx)] + [top[nx, j] for j in range(ny)] +
            [top[i, ny] for i in range(nx, 0, -1)] + [top[0, j] for j in range(ny, 0, -1)])
    low = [bm.verts.new((v.co.x * 0.96, v.co.y * 0.96, z0)) for v in ring]
    n = len(ring)
    for k in range(n):
        m = (k + 1) % n
        bm.faces.new((ring[m], ring[k], low[k], low[m]))
    bm.faces.new(list(reversed(low)))


def stool_mesh(seed, detail, cushion=None, timber="wood_oak"):
    """Diphros: four turned legs, a seat frame with a woven cord seat; sometimes a cushion."""
    rng = random.Random(seed)
    bm = bmesh.new()
    sw, sd, sh = 0.46, 0.38, 0.45
    rail, t = 0.04, 0.034
    for s in (-1, 1):
        box(bm, -sw / 2, sw / 2, s * (sd / 2 - t / 2) - t / 2, s * (sd / 2 - t / 2) + t / 2, sh - rail, sh)
        box(bm, s * (sw / 2 - t / 2) - t / 2, s * (sw / 2 - t / 2) + t / 2, -sd / 2 + t, sd / 2 - t, sh - rail, sh)
    segs = 10 if detail > 0 else 6
    profile = [(0.016, 0.0), (0.02, 0.025), (0.016, 0.09), (0.023, 0.17), (0.015, 0.25),
               (0.02, 0.31), (0.024, 0.35), (0.02, sh - rail)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            _lathe_into(bm, profile, segs, at=(sx * (sw / 2 - t / 2), sy * (sd / 2 - t / 2), 0.0))
        cylinder(bm, (sx * (sw / 2 - t / 2), -sd / 2 + t / 2, 0.17), (sx * (sw / 2 - t / 2), sd / 2 - t / 2, 0.17),
                 0.011, segs=6)
    for sy in (-1, 1):
        cylinder(bm, (-sw / 2 + t / 2, sy * (sd / 2 - t / 2), 0.2), (sw / 2 - t / 2, sy * (sd / 2 - t / 2), 0.2),
                 0.011, segs=6)
    if detail > 0:
        bevelled(bm, 0.003)
    # Mark faces, not counts: the bevel frees face slots that later faces fill, so bmesh's face
    # order no longer follows creation order (that put the seat's rope on parts of the frame).
    wood = set(bm.faces)
    # woven seat: a sagging cord surface inside the frame
    nx, ny = 8, 6
    grid = []
    for i in range(nx + 1):
        row = []
        for j in range(ny + 1):
            u, v = i / nx, j / ny
            x = -sw / 2 + t + (sw - 2 * t) * u
            y = -sd / 2 + t + (sd - 2 * t) * v
            sag = 0.018 * math.sin(math.pi * u) * math.sin(math.pi * v) + rng.uniform(0, 0.002)
            row.append(bm.verts.new((x, y, sh - 0.012 - sag)))
        grid.append(row)
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    woven = set(bm.faces) - wood
    if cushion:
        _cushion_into(bm, sw / 2 - 0.014, sd / 2 - 0.014, sh + 0.0005, rng, fine=detail > 0)
    for face in bm.faces:
        face.material_index = 0 if face in wood else 1 if face in woven else 2
    names = [materials.get(timber), materials.get("rope")] + ([materials.get(cushion)] if cushion else [])
    return _finish(bm, f"stool_{seed}", names)


def klismos_mesh(detail):
    """Klismos: sabre legs splayed fore and aft, the back legs rising into curved stiles that
    carry a concave backrest board; a woven seat. Faces +Y (the sitter looks along +Y)."""
    bm = bmesh.new()
    sw, sd, sh = 0.47, 0.44, 0.45
    segs = 8 if detail > 0 else 5

    def sabre(points, r0, r1):
        n = len(points) - 1
        for i in range(n):
            ra = r0 + (r1 - r0) * i / n
            rb = r0 + (r1 - r0) * (i + 1) / n
            cylinder(bm, points[i], points[i + 1], ra, rb, segs=segs)

    for sx in (-1, 1):
        x = sx * (sw / 2 - 0.03)
        # front leg: from the seat rail, curving forward to the foot
        front = [(x, sd / 2 - 0.03 + 0.14 * (1 - (1 - t) ** 2) * t, sh - 0.04 - (sh - 0.04) * t)
                 for t in [i / 6 for i in range(7)]]
        sabre(front, 0.021, 0.015)
        # back leg: curving backward to the foot, and up into the stile
        back = [(x, -sd / 2 + 0.03 - 0.16 * t ** 1.6, (sh - 0.04) * (1 - t)) for t in [i / 6 for i in range(7)]]
        sabre(back, 0.021, 0.015)
        stile = [(x, -sd / 2 + 0.03 - 0.1 * t ** 1.8, sh - 0.04 + 0.42 * t) for t in [i / 6 for i in range(7)]]
        sabre(stile, 0.02, 0.016)
    for sy in (-1, 1):
        box(bm, -sw / 2, sw / 2, sy * (sd / 2 - 0.03) - 0.017, sy * (sd / 2 - 0.03) + 0.017, sh - 0.045, sh)
    for sx in (-1, 1):
        box(bm, sx * (sw / 2 - 0.03) - 0.017, sx * (sw / 2 - 0.03) + 0.017, -sd / 2 + 0.03, sd / 2 - 0.03,
            sh - 0.045, sh)
    # the backrest: a bent board, concave towards the sitter
    n = 8
    rows = []
    for zz in (sh + 0.26, sh + 0.42):
        row = []
        for i in range(n + 1):
            u = i / n - 0.5
            x = u * (sw + 0.1)
            y = -sd / 2 - 0.07 - 0.06 * (1 - (2 * u) ** 2) * 0.0 + 0.07 * (2 * u) ** 2 - 0.04 + (zz - sh) * 0.1
            row.append((x, y, zz))
        rows.append(row)
    # a closed slab 22 mm thick: front and back faces, then the four edges
    f = [[bm.verts.new((x, y, z)) for x, y, z in row] for row in rows]
    k = [[bm.verts.new((x, y - 0.022, z)) for x, y, z in row] for row in rows]
    for i in range(n):
        bm.faces.new((f[1][i], f[1][i + 1], f[0][i + 1], f[0][i]))      # towards the sitter, +y
        bm.faces.new((k[0][i], k[0][i + 1], k[1][i + 1], k[1][i]))      # back, -y
        bm.faces.new((f[0][i], f[0][i + 1], k[0][i + 1], k[0][i]))      # lower edge, -z
        bm.faces.new((k[1][i], k[1][i + 1], f[1][i + 1], f[1][i]))      # upper edge, +z
    bm.faces.new((k[0][0], k[1][0], f[1][0], f[0][0]))                  # left end, -x
    bm.faces.new((f[0][n], f[1][n], k[1][n], k[0][n]))                  # right end, +x
    if detail > 0:
        bevelled(bm, 0.002)
    wood = set(bm.faces)        # by face, not by count: see stool_mesh
    nx, ny = 8, 7
    grid = [[bm.verts.new((-sw / 2 + 0.05 + (sw - 0.1) * i / nx, -sd / 2 + 0.05 + (sd - 0.1) * j / ny,
                           sh - 0.012 - 0.016 * math.sin(math.pi * i / nx) * math.sin(math.pi * j / ny)))
             for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    for face in bm.faces:
        face.material_index = 0 if face in wood else 1
    return _finish(bm, "klismos", [materials.get("wood_dark"), materials.get("rope")])


def lamp_stand_mesh(detail, height=1.32):
    """Bronze lamp stand: three splayed legs, a slender shaft, a plate on top."""
    bm = bmesh.new()
    segs = 14 if detail > 0 else 8
    for i in range(3):
        a = 2 * math.pi * i / 3
        foot = Vector((0.22 * math.cos(a), 0.22 * math.sin(a), 0.0))
        knee = Vector((0.07 * math.cos(a), 0.07 * math.sin(a), 0.16))
        cylinder(bm, foot + Vector((0, 0, 0.025)), knee, 0.014, 0.018, segs=6)
        _lathe_into(bm, [(0.028, 0.0), (0.03, 0.02), (0.018, 0.04)], 8, at=tuple(foot))
    shaft = [(0.05, 0.14), (0.055, 0.17), (0.03, 0.2), (0.016, 0.24), (0.012, 0.6), (0.011, height - 0.16),
             (0.02, height - 0.13), (0.011, height - 0.1), (0.013, height - 0.04), (0.11, height - 0.025),
             (0.115, height - 0.012), (0.1, height)]
    _lathe_into(bm, shaft, segs)
    return lib.finish(bm, "lamp_stand", materials.get("bronze"), smooth_angle=40.0)


def oil_lamp_mesh(detail, lit=False):
    """Wheel-made terracotta lamp: round body, filling hole, a nozzle to +X; a flame if lit."""
    bm = bmesh.new()
    segs = 16 if detail > 0 else 8
    body = [(0.022, 0.0), (0.038, 0.008), (0.042, 0.016), (0.036, 0.026), (0.02, 0.03), (0.012, 0.031),
            (0.009, 0.026), (0.0, 0.024)]
    _lathe_into(bm, body, segs, caps=(True, False))
    cylinder(bm, (0.025, 0.0, 0.012), (0.075, 0.0, 0.014), 0.012, 0.009, segs=8)
    # a small handle at the back
    cylinder(bm, (-0.04, 0.0, 0.01), (-0.052, 0.0, 0.03), 0.006, segs=6)
    clay_faces = len(bm.faces)
    if lit:
        flame = [(0.0, 0.0), (0.0045, 0.006), (0.006, 0.014), (0.0045, 0.022), (0.0015, 0.032), (0.0, 0.036)]
        _lathe_into(bm, flame, 8, at=(0.078, 0.0, 0.019), caps=(False, False))
    mats = [0] * clay_faces + [1] * (len(bm.faces) - clay_faces)
    names = [materials.get("terracotta")] + ([materials.get("flame")] if lit else [])
    return _finish(bm, "oil_lamp_lit" if lit else "oil_lamp", names, smooth=50.0, face_mats=mats)


def roll_box_mesh(detail, radius=0.15, height=0.34, body="cedar", band="leather_red"):
    """A cylindrical roll box (capsa), open: a turned wooden drum bound near the foot and the
    rim with leather bands standing a little proud, so it reads as a box, not a pail."""
    bm = bmesh.new()
    segs = 24 if detail > 0 else 10
    w = 0.005                                       # how far the bands stand proud
    profile = [(radius - 0.01, 0.012), (radius - 0.004, 0.0), (radius + w, 0.006), (radius + w, 0.05),
               (radius, 0.054), (radius, height - 0.058), (radius + w, height - 0.054), (radius + w, height - 0.006),
               (radius, height), (radius - 0.008, height), (radius - 0.008, 0.016)]
    # material of the band of faces from each profile point to the next: 1 leather, 0 wood
    seg_mats = [1, 1, 1, 1, 0, 1, 1, 1, 0, 0]
    faces = _lathe_into(bm, profile, segs, caps=(True, True))
    mats = [seg_mats[i // segs] if i < len(seg_mats) * segs else 0 for i in range(len(faces))]
    return _finish(bm, f"roll_box_{body}", [materials.get(body), materials.get(band)], smooth=40.0, face_mats=mats)


def lid_mesh(detail, radius=0.157, body="cedar", band="leather_red"):
    """The lid: a leather-bound skirt, a wooden top and a turned knob."""
    bm = bmesh.new()
    segs = 24 if detail > 0 else 10
    profile = [(radius, 0.0), (radius, 0.045), (radius - 0.01, 0.05), (0.03, 0.055), (0.024, 0.062),
               (0.028, 0.072), (0.0, 0.076)]
    faces = _lathe_into(bm, profile, segs, caps=(True, False))
    mats = [1 if i < segs else 0 for i in range(len(faces))]
    return _finish(bm, f"roll_box_lid_{body}", [materials.get(body), materials.get(band)], smooth=40.0, face_mats=mats)


def basket_mesh(detail, radius=0.21, height=0.19):
    """A coiled basket, the Egyptian kind: coils of grass stacked up a slightly flared wall,
    each standing a little proud, a thicker coil at the rim, a plain inside."""
    bm = bmesh.new()
    segs = 40 if detail > 0 else 12
    coils = max(3, round(height / 0.0135)) if detail > 0 else 3
    pitch = height / coils
    profile = [(radius * 0.80, 0.0, 0.0)]
    for c in range(coils):
        t = (c + 0.5) / coils
        rc = radius * (0.82 + 0.18 * t ** 0.8) * (1.0 + 0.004 * math.sin(c * 2.3))
        for f in ((0.12, 0.5, 0.88) if detail > 0 else (0.5,)):
            profile.append((rc + 0.0032 * math.sin(math.pi * f), c * pitch + f * pitch, 1.0))
    rim = radius + 0.004
    profile += [(rim + 0.006, height + 0.003, 1.0), (rim + 0.002, height + 0.011, 1.0),
                (rim - 0.011, height + 0.007, 1.0), (radius * 0.93, height * 0.5, 0.0), (radius * 0.77, 0.012, 0.0)]
    rings = []
    for r, z, hand in profile:
        ring = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            wob = 1.0 + hand * (0.012 * math.sin(3 * a + 0.7 + z * 9.0) + 0.006 * math.sin(7 * a + 1.0))
            ring.append(bm.verts.new((r * wob * math.cos(a), r * wob * math.sin(a), z)))
        rings.append(ring)
    for low, high in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return lib.finish(bm, "basket", materials.get("rope"), smooth_angle=60.0)


def tablet_mesh(detail, open_=False):
    """A wax tablet (deltos): a wooden leaf 15 x 11 cm with a raised border round dark wax;
    open, two leaves side by side as a diptych, the second lying a little askew."""
    bm = bmesh.new()
    L, W, T, rim = 0.15, 0.11, 0.009, 0.011
    leaves = [(0.0, 0.0, 0.0)] + ([(0.0, W + 0.004, math.radians(3.0))] if open_ else [])
    wax_faces = []
    for ox, oy, tilt in leaves:
        start = len(bm.faces)
        box(bm, -L / 2, L / 2, oy - W / 2, oy + W / 2, 0.0, T - 0.0025)
        for x0, x1, y0, y1 in ((-L / 2, L / 2, oy - W / 2, oy - W / 2 + rim), (-L / 2, L / 2, oy + W / 2 - rim, oy + W / 2),
                               (-L / 2, -L / 2 + rim, oy - W / 2 + rim, oy + W / 2 - rim),
                               (L / 2 - rim, L / 2, oy - W / 2 + rim, oy + W / 2 - rim)):
            box(bm, x0, x1, y0, y1, T - 0.0025, T)
        wood_end = len(bm.faces)
        box(bm, -L / 2 + rim, L / 2 - rim, oy - W / 2 + rim, oy + W / 2 - rim, T - 0.0025, T - 0.001)
        wax_faces += list(range(wood_end, len(bm.faces)))
        if tilt:
            verts = {v for f in list(bm.faces)[start:] for v in f.verts}
            bmesh.ops.rotate(bm, verts=list(verts), cent=(0.0, oy - W / 2, 0.0), matrix=Matrix.Rotation(tilt, 3, "X"))
    bm.faces.ensure_lookup_table()
    wax = set(wax_faces)
    mats = [1 if i in wax else 0 for i in range(len(bm.faces))]
    return _finish(bm, "wax_tablet_open" if open_ else "wax_tablet", [materials.get("wood_oak"), _material("ink", "basalt_black")],
                   smooth=30.0, face_mats=mats)


def ink_pot_mesh(detail):
    bm = bmesh.new()
    segs = 14 if detail > 0 else 8
    _lathe_into(bm, [(0.02, 0.0), (0.026, 0.012), (0.024, 0.032), (0.015, 0.042), (0.016, 0.047),
                     (0.012, 0.047), (0.011, 0.036)], segs, caps=(True, False))
    clay = len(bm.faces)
    _lathe_into(bm, [(0.0, 0.036), (0.011, 0.036)], segs, caps=(False, False))
    mats = [0] * clay + [1] * (len(bm.faces) - clay)
    return _finish(bm, "ink_pot", [materials.get("terracotta"), _material("ink", "basalt_black")],
                   smooth=50.0, face_mats=mats)


def pen_mesh():
    bm = bmesh.new()
    cylinder(bm, (0.0, 0.0, 0.0), (0.19, 0.0, 0.0), 0.0035, 0.0032, segs=6)
    cylinder(bm, (0.19, 0.0, 0.0), (0.205, 0.0, 0.0), 0.0032, 0.0004, segs=6, caps=False)
    return lib.finish(bm, "reed_pen", materials.get("papyrus_aged"), smooth_angle=60.0)


def open_roll_mesh(seed, detail):
    """A roll open for reading: a sheet between two rolled ends, curling up into each, with
    columns of writing as fine dark strokes. Lies along X, the sheet's height along Y."""
    rng = random.Random(seed)
    H = rng.uniform(0.24, 0.3)                  # roll height: the sheet's width on the table
    span = rng.uniform(0.34, 0.5)               # distance between the two rolled ends
    rl, rr = rng.uniform(0.016, 0.026), rng.uniform(0.012, 0.022)
    bm = bmesh.new()
    segs = 16 if detail > 0 else 8
    mats = []

    def add_roll(xc, r):
        n0 = len(bm.faces)
        cylinder(bm, (xc, -H / 2, r), (xc, H / 2, r), r, segs=segs)
        mats.extend([0] * (len(bm.faces) - n0))

    add_roll(-span / 2, rl)
    add_roll(span / 2, rr)

    # sheet profile: Hermite from each roll's inner shoulder down to the table
    def curl(x0, z0, slope0, x1):
        pts = []
        for i in range(1, 7):
            t = i / 7
            h00, h10, h01 = 2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t, -2 * t ** 3 + 3 * t ** 2
            pts.append((x0 + (x1 - x0) * t, h00 * z0 + h10 * (x1 - x0) * slope0 + h01 * 0.0006))
        return pts
    c = 0.055
    a = math.radians(40)
    xl = -span / 2 + rl * math.cos(a)
    xr = span / 2 - rr * math.cos(a)
    left = [(xl, rl * (1 + math.sin(a)))] + curl(xl, rl * (1 + math.sin(a)), -1.0, xl + c)
    right = [(xr, rr * (1 + math.sin(a)))] + curl(xr, rr * (1 + math.sin(a)), 1.0, xr - c)
    flat_steps = 6
    mid = [(xl + c + (xr - c - xl - c) * i / flat_steps, 0.0006) for i in range(1, flat_steps)]
    profile = left + mid + list(reversed(right))
    rows = []
    for x, z in profile:
        rows.append([bm.verts.new((x, y, z + 0.0008 * math.sin(7 * x + 3 * y))) for y in (-H / 2, 0.0, H / 2)])
    n0 = len(bm.faces)
    for a_row, b_row in zip(rows, rows[1:]):
        for j in range(2):
            bm.faces.new((a_row[j], b_row[j], b_row[j + 1], a_row[j + 1]))
    mats.extend([0] * (len(bm.faces) - n0))

    # writing: columns across the flat stretch, lines running along X
    x_start, x_end = xl + c + 0.012, xr - c - 0.012
    col_w, gap = rng.uniform(0.055, 0.075), rng.uniform(0.014, 0.02)
    margin = H * 0.12
    line = 0.0046
    x = x_start
    n0 = len(bm.faces)
    if detail >= 0:
        while x + col_w <= x_end:
            y = -H / 2 + margin
            while y < H / 2 - margin:
                xx = x
                while xx < x + col_w - 0.004:
                    w = min(rng.uniform(0.005, 0.02), x + col_w - xx)
                    z = 0.0006 + 0.0008 * math.sin(7 * (xx + w / 2) + 3 * y) + 0.00025
                    v = [bm.verts.new(p) for p in ((xx, y, z), (xx + w, y, z), (xx + w, y + 0.0011, z),
                                                     (xx, y + 0.0011, z))]
                    bm.faces.new(v)
                    xx += w + rng.uniform(0.002, 0.004)
                y += line
            x += col_w + gap
    mats.extend([1] * (len(bm.faces) - n0))
    mesh = lib.finish(bm, f"open_roll_{seed}", None, smooth_angle=45.0)
    mesh.materials.append(materials.get("papyrus"))
    mesh.materials.append(_material("ink", "basalt_black"))
    mesh.polygons.foreach_set("material_index", mats)
    return mesh, span, H


# ---------------------------------------------------------------------------------------
# Placement

class Kit:
    def __init__(self, ctx, roll_meshes):
        d = ctx.detail
        # oak most often, and now and then a table of dark wood or of cedar: their sheens differ
        self.tables = [table_mesh(11, d), table_mesh(12, d), table_mesh(13, d, "wood_dark"),
                       table_mesh(14, d, "cedar")]
        self.stools = [stool_mesh(21, d), stool_mesh(22, d), stool_mesh(23, d, "wool_red"),
                       stool_mesh(24, d, "wool_blue"), stool_mesh(25, d), stool_mesh(26, d, timber="wood_dark")]
        self.klismos = klismos_mesh(d)
        self.lamp_stand = lamp_stand_mesh(d)
        self.lamp = oil_lamp_mesh(d)
        self.lamp_lit = oil_lamp_mesh(d, lit=True)
        self.boxes = [roll_box_mesh(d, 0.15, 0.34, "cedar"), roll_box_mesh(d, 0.13, 0.3, "wood_oak")]
        self.lids = {0.15: lid_mesh(d, 0.157, "cedar"), 0.13: lid_mesh(d, 0.137, "wood_oak")}
        self.basket = basket_mesh(d)
        self.ink = ink_pot_mesh(d)
        self.pen = pen_mesh()
        self.open_rolls = [open_roll_mesh(31 + i, d) for i in range(4 if d else 2)]
        self.tablets = [tablet_mesh(d, False), tablet_mesh(d, True)]
        self.rolls = roll_meshes


def _place(coll, name, mesh, loc, yaw=0.0, rot=None, scale=(1.0, 1.0, 1.0)):
    return lib.add(name, mesh, coll, loc=tuple(loc), rot=rot if rot is not None else (0.0, 0.0, yaw), scale=scale)


def _local(origin, yaw, x, y, z=0.0):
    c, s = math.cos(yaw), math.sin(yaw)
    return (origin[0] + c * x - s * y, origin[1] + s * x + c * y, origin[2] + z)


def _roll_lying(coll, kit, rng, name, at, yaw, z_bottom, radius=None):
    """A closed roll lying flat with its axis horizontal at heading `yaw`."""
    r = radius or min(0.034, max(0.021, rng.gauss(0.0275, 0.003)))
    mesh = rng.choice(kit.rolls)
    length = rng.uniform(0.24, 0.31)
    c, s = math.cos(yaw), math.sin(yaw)
    loc = (at[0] - c * length / 2, at[1] - s * length / 2, z_bottom + r)
    _place(coll, name, mesh, loc, rot=(rng.uniform(0, 6.28), 0.0, yaw),
           scale=(length / 0.27, r / 0.0275, r / 0.0275))
    return r


def _overlap(a, b, gap=0.03):
    """Whether two footprints (x, y, half length, half width, angle) in one frame come closer
    than `gap`: the separating-axis test for two rectangles."""
    for axis in (a[4], a[4] + math.pi / 2, b[4], b[4] + math.pi / 2):
        ax, ay = math.cos(axis), math.sin(axis)
        spans = []
        for x, y, hl, hw, angle in (a, b):
            c = x * ax + y * ay
            r = hl * abs(math.cos(angle - axis)) + hw * abs(math.sin(angle - axis))
            spans.append((c - r, c + r))
        if spans[0][1] + gap <= spans[1][0] or spans[1][1] + gap <= spans[0][0]:
            return False
    return True


def _table_set(coll, kit, rng, tag, centre, yaw, lamp=None, lamp_end=None, away=None):
    """A table at `centre` with its length along `yaw`, stools along both long sides, an open
    roll in front of most seats, closed rolls stacked down the middle. `away` (+1 or -1) is the
    end the lamp must stand at when another table is pushed against the other one."""
    H = D.kit.table.height
    L, W = D.kit.table.length, D.kit.table.width
    count = 1
    _place(coll, f"table_{tag}", rng.choice(kit.tables), (centre[0], centre[1], 0.0), yaw)
    # the lamp stand first, off a corner, clear of the table ends; the seats keep clear of it
    if lamp:
        end = lamp_end or rng.choice((-1, 1))
        lx = (away or end) * (L / 2 + rng.uniform(0.12, 0.22))
        ly = rng.choice((-1, 1)) * (W / 2 + rng.uniform(0.3, 0.42))
        count += _lamp(coll, kit, f"lamp_{tag}", _local(centre, yaw, lx, ly), lit=(lamp == "lit"), rng=rng)
    footprints = [(lx, ly, 0.2, 0.2, 0.0)] if lamp else []
    seats = []
    for side in (-1, 1):
        n = rng.choice((1, 2, 2, 3))
        for i in range(n):
            u = (i + 0.5) / n - 0.5
            x = u * (L - 0.55) + rng.uniform(-0.07, 0.07)
            y = side * (W / 2 + rng.uniform(0.16, 0.28))
            chair = rng.random() < 0.12       # now and then a klismos chair, facing the table
            # footprint half sizes and centre offset in the table's frame: a stool, or a chair
            # with its splayed legs and back
            half, off = ((0.26, 0.28), side * 0.05) if chair else ((0.23, 0.19), 0.0)
            turn = rng.uniform(-0.15, 0.15)
            pulled = rng.random() < 0.42
            spot = (x, y, turn)
            if pulled:              # pushed back as someone got up, at any angle
                spot = (x + rng.uniform(-0.12, 0.12), y + side * rng.uniform(0.15, 0.5), rng.uniform(-1.1, 1.1))
                if any(_overlap((spot[0], spot[1] + off, *half, spot[2]), f) for f in footprints):
                    spot, pulled = (x, y, turn), False      # no room: left at the table
            if any(_overlap((spot[0], spot[1] + off, *half, spot[2]), f) for f in footprints):
                continue                                    # no room at all: no seat here
            x, y, turn = spot
            footprints.append((x, y + off, *half, turn))
            if chair:
                _place(coll, f"chair_{tag}_{side}{i}", kit.klismos, _local(centre, yaw, x, y + off),
                       yaw + (math.pi if side > 0 else 0.0) + turn)
            else:
                _place(coll, f"stool_{tag}_{side}{i}", rng.choice(kit.stools), _local(centre, yaw, x, y), yaw + turn)
            seats.append((x, side, pulled))
            count += 1
    top = (centre[0], centre[1], H)
    taken = []
    for k, (x, side, pulled) in enumerate(seats):
        last = k == len(seats) - 1
        if pulled and rng.random() < 0.5:     # the reader left; often the roll is still open
            continue
        if rng.random() > 0.8 and not (lamp and last and not taken):
            # at a lamp, someone has been reading: at least one roll lies open. Elsewhere a
            # seat without a roll often has a wax tablet for notes
            if rng.random() < 0.65:
                _place(coll, f"tablet_{tag}_{k}", rng.choice(kit.tablets),
                       _local(top, yaw, x + rng.uniform(-0.1, 0.1), side * (W / 2 - rng.uniform(0.1, 0.16))),
                       yaw + (math.pi if side > 0 else 0.0) + rng.uniform(-0.35, 0.35))
                count += 1
            continue
        mesh, span, height = rng.choice(kit.open_rolls)
        y = side * (W / 2 - height / 2 - rng.uniform(0.03, 0.07))
        x += rng.uniform(-0.05, 0.05)
        _place(coll, f"open_{tag}_{k}", mesh, _local(top, yaw, x, y),
               yaw + (math.pi if side > 0 else 0.0) + rng.uniform(-0.12, 0.12))
        taken.append((x - span / 2 - 0.05, x + span / 2 + 0.05))
        count += 1
        if rng.random() < 0.55:
            ix = x + rng.choice((-1, 1)) * (span / 2 + rng.uniform(0.05, 0.09))
            if abs(ix) < L / 2 - 0.06:
                iy = side * (W / 2 - rng.uniform(0.07, 0.12))
                _place(coll, f"ink_{tag}_{k}", kit.ink, _local(top, yaw, ix, iy), rng.uniform(0, 6.28))
                for p in range(rng.choice((1, 1, 2))):
                    _place(coll, f"pen_{tag}_{k}{p}", kit.pen,
                           _local(top, yaw, ix + rng.uniform(0.03, 0.06), iy - side * (0.03 + 0.02 * p), 0.0035),
                           yaw + rng.uniform(-0.5, 0.5))
                count += 2
            elif rng.random() < 0.4:
                tx = x + rng.choice((-1, 1)) * (span / 2 + rng.uniform(0.1, 0.14))
                if abs(tx) < L / 2 - 0.09:
                    _place(coll, f"tablet_{tag}_{k}", kit.tablets[0],
                           _local(top, yaw, tx, side * (W / 2 - rng.uniform(0.1, 0.14))),
                           yaw + rng.uniform(-0.6, 0.6))
                    count += 1
    # down the middle: stacks of closed rolls, now and then a small roll box
    for k in range(rng.choice((1, 2, 2, 3))):
        x = rng.uniform(-L / 2 + 0.25, L / 2 - 0.25)
        clear = all(not (a - 0.16 < x < b + 0.16) for a, b in taken)
        pick = rng.random()
        if clear and pick < 0.22:
            at = _local(top, yaw, x, rng.uniform(-0.03, 0.03))
            if rng.random() < 0.5:
                count += _closed_box(coll, kit, rng, f"tbox_{tag}_{k}", at)
            else:
                count += 1 + _boxed_rolls(coll, kit, rng, f"tbox_{tag}_{k}", at, small=True)
            taken.append((x - 0.15, x + 0.15))
            continue
        if clear and pick < 0.36:
            count += 1 + _basket(coll, kit, rng, f"tbasket_{tag}_{k}", _local(top, yaw, x, 0.0), size=0.7)
            taken.append((x - 0.16, x + 0.16))
            continue
        count += _pyramid(coll, kit, rng, f"stack_{tag}_{k}", _local(top, yaw, x, rng.uniform(-0.02, 0.02)),
                          H, yaw + rng.uniform(-0.15, 0.15), rng.choice((1, 2, 2, 3, 3)))
    return count


def _pyramid(coll, kit, rng, tag, at, z, heading, width):
    """A little pyramid of closed rolls lying at heading, each row resting in the hollows of
    the one below; returns the number of rolls."""
    across = (-math.sin(heading), math.cos(heading))
    r = rng.uniform(0.024, 0.031)
    n = 0
    for row in range(width):
        for j in range(width - row):
            if row and row == width - 1 and rng.random() < 0.25:
                continue            # the top roll taken away
            off = (j - (width - row - 1) / 2) * (2 * r + 0.002)
            p = (at[0] + across[0] * off + rng.uniform(-0.01, 0.01), at[1] + across[1] * off)
            _roll_lying(coll, kit, rng, f"{tag}{row}{j}", p, heading + rng.uniform(-0.06, 0.06),
                        z + row * r * 1.72, radius=r * rng.uniform(0.96, 1.0))
            n += 1
    return n


def galleries(ctx, coll, kit, ladders):
    """The gallery decks, seen close from S8: now and then by the cupboards a basket of rolls,
    a little pile, a roll box or a roll dropped with its tag, kept clear of the ladder feet."""
    rng = random.Random(ctx.seed * 7907 + 3)
    hall = D.hall
    face = hall.nave_width / 2 + hall.aisle_width
    count = 0
    for level, z in enumerate(hall.aisle.gallery_levels, start=1):
        z += 0.005                                      # on the deck boards
        for side in (-1, 1):
            for b in range(3, 23):
                y = (b + 0.5) * hall.bay + rng.uniform(-1.9, 1.9)
                s8_view = side < 0 and level == 2 and 40.0 < y < 75.0
                if rng.random() > (0.75 if s8_view else 0.3):
                    continue
                if any(ls == side and ll == level and abs(ly - y) < 1.3 for ls, ll, ly in ladders):
                    continue
                x = side * (face - rng.uniform(0.3, 0.6))
                tag = f"deck_{'LR'[side > 0]}{level}{b:02d}"
                pick = rng.random()
                if pick < 0.32:
                    count += 1 + _basket(coll, kit, rng, tag, (x, y, z))
                elif pick < 0.62:
                    count += _pyramid(coll, kit, rng, tag, (x, y), z, math.pi / 2 + rng.uniform(-0.3, 0.3),
                                      rng.choice((2, 3, 3, 4)))
                elif pick < 0.8:
                    count += _closed_box(coll, kit, rng, tag, (x, y, z), large=rng.random() < 0.5)
                    if rng.random() < 0.4:
                        count += _closed_box(coll, kit, rng, f"{tag}b", (x, y + rng.choice((-1, 1)) * 0.36, z))
                else:
                    _roll_lying(coll, kit, rng, tag, (x - side * rng.uniform(0.2, 0.6), y), rng.uniform(0, 6.28), z)
                    count += 1
    return count


def _lamp(coll, kit, tag, at, lit, rng):
    stand_h = 1.32
    _place(coll, f"{tag}_stand", kit.lamp_stand, (at[0], at[1], 0.0), rng.uniform(0, 6.28))
    _place(coll, f"{tag}_lamp", kit.lamp_lit if lit else kit.lamp, (at[0], at[1], stand_h), rng.uniform(0, 6.28))
    return 2


def _boxed_rolls(coll, kit, rng, tag, at, small=False):
    """A roll box with rolls standing in it; its lid off and leaning, or on the floor."""
    box_mesh = kit.boxes[1] if small else rng.choice(kit.boxes)
    radius = 0.13 if box_mesh is kit.boxes[1] else 0.15
    height = 0.3 if box_mesh is kit.boxes[1] else 0.34
    _place(coll, tag, box_mesh, at, rng.uniform(0, 6.28))
    n = 0
    ring = [(0.0, 0.0)] + [(0.06 * math.cos(a), 0.06 * math.sin(a)) for a in
                           [2 * math.pi * i / 6 + rng.uniform(-0.2, 0.2) for i in range(6)]]
    ring += [(0.1 * math.cos(a), 0.1 * math.sin(a)) for a in [2 * math.pi * i / 9 for i in range(9)]]
    for dx, dy in ring:
        if (dx * dx + dy * dy) ** 0.5 > radius - 0.035 or rng.random() < 0.15:
            continue
        length = rng.uniform(0.25, 0.31)
        lean_x, lean_y = rng.uniform(-0.06, 0.06), rng.uniform(-0.06, 0.06)
        r = rng.uniform(0.022, 0.03)
        # stand the roll on its back end: local +X (into the roll) turned to point down
        rot = (Matrix.Rotation(rng.uniform(0, 6.28), 4, "Z") @ Matrix.Rotation(lean_x, 4, "X")
               @ Matrix.Rotation(lean_y, 4, "Y") @ Matrix.Rotation(math.pi / 2, 4, "Y")).to_euler("XYZ")
        _place(coll, f"{tag}_r{n}", rng.choice(kit.rolls), (at[0] + dx, at[1] + dy, at[2] + 0.012 + length),
               rot=rot, scale=(length / 0.27, r / 0.0275, r / 0.0275))
        n += 1
    if not small and rng.random() < 0.7:          # the lid set down beside it, on the room side
        _place(coll, f"{tag}_lid", kit.lids[radius],
               (at[0] - math.copysign(radius + 0.2, at[0]), at[1] + rng.uniform(-0.1, 0.1), at[2]),
               rng.uniform(0, 6.28))
    return n


def _closed_box(coll, kit, rng, tag, at, large=False):
    """A roll box with its lid on."""
    radius, height = (0.15, 0.34) if large else (0.13, 0.3)
    _place(coll, tag, kit.boxes[0 if large else 1], at, rng.uniform(0, 6.28))
    _place(coll, f"{tag}_lid", kit.lids[radius], (at[0], at[1], at[2] + height - 0.035), rng.uniform(0, 6.28))
    return 2


def _basket(coll, kit, rng, tag, at, size=1.0):
    """A wicker basket with rolls standing in it, leaning against each other and the rim."""
    _place(coll, tag, kit.basket, at, rng.uniform(0, 6.28), scale=(size, size, size))
    n = 0
    for i in range(rng.randint(5, 9) if size > 0.8 else rng.randint(3, 5)):
        a = rng.uniform(0, 6.28)
        d = rng.uniform(0.02, 0.12) * size
        length = rng.uniform(0.25, 0.31)
        r = rng.uniform(0.022, 0.03)
        lean = rng.uniform(0.12, 0.42)
        heading = a + rng.uniform(-0.5, 0.5)       # lean outwards, roughly away from the centre
        rot = (Matrix.Rotation(heading, 4, "Z") @ Matrix.Rotation(lean, 4, "Y")
               @ Matrix.Rotation(math.pi / 2, 4, "Y")).to_euler("XYZ")
        foot = (at[0] + d * math.cos(a), at[1] + d * math.sin(a), at[2] + 0.02 * size)
        top = Matrix.Rotation(heading, 4, "Z") @ Matrix.Rotation(lean, 4, "Y") @ Vector((0.0, 0.0, length))
        _place(coll, f"{tag}_r{i}", rng.choice(kit.rolls), (foot[0] + top.x, foot[1] + top.y, foot[2] + top.z),
               rot=rot, scale=(length / 0.27, r / 0.0275, r / 0.0275))
        n += 1
    return n


def build(ctx, coll, rng, roll_meshes, ladders=()):
    rng = random.Random(ctx.seed * 104729 + 7)
    camera = Vector(ctx.shot.camera.pos)
    reach = 40.0 if ctx.detail == 0 else 1e9
    kit = Kit(ctx, roll_meshes)
    hall = D.hall
    bay = hall.bay
    aisle_mid = hall.nave_width / 2 + hall.aisle_width * 0.45
    objects = 0
    tables = 0
    # lit lamps: two in the left aisle that S8 looks down from the gallery, one near S7's
    # camera in the right aisle, three deep in the hall
    lit_bays = {(-1, 11), (-1, 15), (1, 14), (1, 19), (-1, 20), (1, 21)}
    for side in (-1, 1):
        for b in range(hall.bays):
            yc = (b + 0.5) * bay
            if not Y_RANGE[0] <= yc <= Y_RANGE[1]:
                continue
            # the aisle: a table in most bays, set as it was last used rather than in file: off
            # the line, skewed now and then, two pushed end to end in a few bays, none in others
            centre = Vector((side * (aisle_mid + rng.uniform(-0.55, 0.55)), yc + rng.uniform(-0.9, 0.9), 0.0))
            if (centre - camera).length > reach:
                continue
            lamp = "lit" if (side, b) in lit_bays else ("unlit" if rng.random() < 0.42 else None)
            across = rng.random() < 0.32
            if across:      # length across the aisle, from just clear of the column plinth
                centre.x = side * (hall.nave_width / 2 + hall.column.plinth_side / 2 + 0.35 + D.kit.table.length / 2)
                centre.y = yc + rng.choice((-1, 1)) * rng.uniform(0.0, 0.6)
            if (side, b) == LADDER_CLEAR and not across:
                centre.x = side * (hall.nave_width / 2 + 2.6)     # keep 1 m+ clear of the ladder foot
            pick = rng.random()
            if pick < 0.86 or lamp == "lit":
                skew = rng.choice((-1, 1)) * rng.uniform(0.08, 0.3) if rng.random() < 0.3 else rng.uniform(-0.04, 0.04)
                if across:
                    skew *= 0.4             # across, a skewed table would reach the plinth
                yaw = (0.0 if across else math.pi / 2) + skew
                tag = f"{'LR'[side > 0]}{b:02d}"
                pair = not across and pick < 0.12 and (side, b) != LADDER_CLEAR
                if pair:        # the two tables together keep to their own bay
                    s_pair = rng.choice((-1, 1))
                    centre.y = yc + s_pair * rng.uniform(1.1, 1.3)
                # across the aisle, a lamp goes at the wall end, away from the column plinths
                objects += _table_set(coll, kit, rng, tag, centre, yaw, lamp, lamp_end=side if across else None,
                                      away=s_pair if pair else None)
                tables += 1
                if pair:
                    # a second table pushed against the first's end, not quite square to it
                    along = Vector((math.cos(yaw), math.sin(yaw), 0.0))
                    other = centre - along * s_pair * (D.kit.table.length + 0.01)
                    other.x += rng.uniform(-0.06, 0.06)
                    objects += _table_set(coll, kit, rng, tag + "b", other, yaw + rng.uniform(-0.05, 0.05))
                    tables += 1
            else:
                at = (centre.x, centre.y - 0.6, 0.0)
                objects += _boxed_rolls(coll, kit, rng, f"box_{'LR'[side > 0]}{b:02d}", at)
                objects += _basket(coll, kit, rng, f"basket_{'LR'[side > 0]}{b:02d}", (centre.x + 0.4, centre.y + 0.5, 0.0))
            # near the cupboards: a basket or a box set down by the wall now and then
            if rng.random() < 0.25 and (side, b) != LADDER_CLEAR:
                wx = side * (hall.nave_width / 2 + hall.aisle_width - 0.55)
                objects += _basket(coll, kit, rng, f"wbasket_{'LR'[side > 0]}{b:02d}",
                                   (wx, yc + rng.uniform(-1.5, 1.5), 0.0))
            # nave edge: a table in most odd bays, along the nave, not quite in file. Three always
            # stand, close to (±5.55, bay centre): the figures team seats readers at the ones
            # nearest y 45 on the right and y 64 on the left (bays 7 and 11), and the camera
            # proposed for S8 (#32) looks at the right one in bay 11, at (5.55, 62.1, 0.74).
            kept = (side, b) in ((1, 7), (-1, 11), (1, 11))
            present = b % 2 == 1 and rng.random() < 0.85
            if present or (kept and b % 2 == 1):
                # a kept table the draw left out takes its own stream, so the rest of the floor
                # is laid out as if it were not there
                tag = f"N{'LR'[side > 0]}{b:02d}"
                trng = rng if present else random.Random(f"{ctx.seed}:{tag}")
                jx, jy = trng.uniform(-0.03, 0.12), trng.uniform(-0.6, 0.6)
                skew = trng.uniform(-0.1, 0.1) if trng.random() < 0.35 else trng.uniform(-0.03, 0.03)
                if kept:        # close to where they stood, and not quite square
                    jx, jy, skew = jx * 0.3, jy * 0.25, skew * 0.3
                # seats stay out of the clear 8 m
                edge = Vector((side * (NAVE_CLEAR + (1.55 if kept else 1.6) + jx), yc + jy, 0.0))
                yaw = math.pi / 2 + skew
                objects += _table_set(coll, kit, trng, tag, edge, yaw)
                tables += 1
    # rolls dropped on the floor: in the right aisle beyond the S7 ladder, in the left aisle,
    # and at the nave edge, each clear of tables, seats and the figures' standing room
    for name, at in (("dropped_a", (14.2, 81.3)), ("dropped_b", (-14.3, 59.6)), ("dropped_c", (4.7, 97.3))):
        _roll_lying(coll, kit, rng, name, at, rng.uniform(0, 6.28), 0.0)
        objects += 1
    deck = galleries(ctx, coll, kit, ladders) if ctx.detail > 0 else 0
    return f"reading floor: {tables} tables, {objects} objects; gallery decks: {deck} objects"
