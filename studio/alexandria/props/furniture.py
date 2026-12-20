"""Ladders, tables, stools, lamp stands, roll boxes, baskets and the things on the tables.

Greek forms of the third century BCE: four-legged rectangular tables (trapeza), the
backless diphros stool, the klismos chair, tall bronze lamp stands (lychnouchoi, after
the Etruscan and Greek candelabra, analogy) carrying wheel-made terracotta oil lamps,
cylindrical roll boxes (capsa/kiste, analogy) and wicker baskets. Sizes are our invention
unless a block of dimensions.json gives them.
"""
import math
import random

import bmesh
from mathutils import Matrix, Vector

from .. import lib, materials
from ..config import D


def box(bm, x0, x1, y0, y1, z0, z1, taper=(1.0, 1.0)):
    """A box whose top face is scaled by `taper` (x, y) about its centre."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    tx, ty = taper

    def top(x, y):
        return (cx + (x - cx) * tx, cy + (y - cy) * ty)
    v = [bm.verts.new(p) for p in (
        (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
        (*top(x0, y0), z1), (*top(x1, y0), z1), (*top(x1, y1), z1), (*top(x0, y1), z1))]
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in f])
    return v


def cylinder(bm, p0, p1, r0, r1=None, segs=10, caps=True):
    """A (tapered) cylinder from point p0 to p1."""
    r1 = r0 if r1 is None else r1
    p0, p1 = Vector(p0), Vector(p1)
    axis = (p1 - p0).normalized()
    helper = Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))
    u = axis.cross(helper).normalized()
    w = axis.cross(u)
    rings = []
    for p, r in ((p0, r0), (p1, r1)):
        rings.append([bm.verts.new(p + r * (math.cos(2 * math.pi * i / segs) * u +
                                            math.sin(2 * math.pi * i / segs) * w)) for i in range(segs)])
    a, b = rings
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps:
        bm.faces.new(list(reversed(a)))
        bm.faces.new(b)
    return rings


def bevelled(bm, offset):
    try:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=offset, segments=1, affect="EDGES",
                        clamp_overlap=True)
    except Exception as error:  # pragma: no cover
        print(f"[props] bevel skipped: {error}")


# ---------------------------------------------------------------------------------------
# Ladders

def ladder_mesh(length, seed, detail):
    """A timber ladder standing on its feet at the origin, running up +Z.
    Rails are deeper (x) than wide (y); round rungs pass through them (through-tenons)."""
    rng = random.Random(seed)
    spec = D.kit.ladder
    width = spec.width
    rail_d0, rail_w0 = 0.078, 0.05
    bm = bmesh.new()
    for side in (-1, 1):
        yc = side * (width / 2 - rail_w0 / 2)
        box(bm, -rail_d0 / 2, rail_d0 / 2, yc - rail_w0 / 2, yc + rail_w0 / 2, 0.0, length,
            taper=(0.8, 0.86))
    r = 0.0175
    z = spec.rung_spacing * 0.85
    segs = 10 if detail > 0 else 6
    while z < length - 0.12:
        u = z / length
        half = width / 2 - rail_w0 * 0.07 * u
        sag = rng.uniform(-0.004, 0.004)
        cylinder(bm, (0.0, -half - 0.012, z + sag), (0.0, half + 0.012, z - sag), r * rng.uniform(0.92, 1.05),
                 segs=segs)
        z += spec.rung_spacing + rng.uniform(-0.006, 0.006)
    if detail > 0:
        bevelled(bm, 0.004)
    return lib.finish(bm, f"ladder_{seed}", materials.get("wood_dark"), smooth_angle=35.0)


def place_ladder(coll, name, mesh, side, y, foot_z, top_z, face_x, lean_deg=75.5, tilt_deg=0.0, yaw_deg=0.0):
    """Lean a ladder against a cupboard face at x = side * face_x.

    The ladder leans towards the wall by (90 - lean) degrees, then tilts sideways about the
    axis normal to the wall, which keeps both rail tops on the face."""
    length = (top_z - foot_z) / math.sin(math.radians(lean_deg))
    beta = math.radians(90.0 - lean_deg)
    rot = (Matrix.Rotation(math.pi if side < 0 else 0.0, 4, "Z")
           @ Matrix.Rotation(math.radians(tilt_deg) * side, 4, "X")
           @ Matrix.Rotation(math.radians(yaw_deg), 4, "Z")
           @ Matrix.Rotation(beta, 4, "Y"))
    top_back = rot @ Vector((0.039, 0.0, length))
    foot = Vector((side * face_x - top_back.x, y - top_back.y, foot_z))
    return lib.add(name, mesh, coll, loc=foot, rot=rot.to_euler("XYZ")), length
