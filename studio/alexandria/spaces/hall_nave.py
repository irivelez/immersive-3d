"""The nave elevation: the two colossal colonnades, their antae and entablatures, and the
clerestory wall above them with its splayed openings and bronze grilles.

Owner: the orders session. Every number comes from D.hall (dimensions.json).
"""
import math

import bpy

from .. import lib, materials
from ..config import D
from ..kit import orders, orders_geo as geo


def _rot(k):
    """Instance turn for column k: a quarter turn puts the volutes along the nave (+Y);
    every few columns turn a further half (12 whole flutes) so the joints do not repeat."""
    flip = ((k * 7 + 3) % 5) in (1, 3)
    return math.pi / 2 + (math.pi if flip else 0.0)


VARIANTS_PER_ROW = 4


def _variant(k, s):
    """Which weathered variant stands at bay k on side s: neighbours always differ."""
    return 1 + (k * 3 + (2 if s > 0 else 0) + 2 * (k // 7)) % VARIANTS_PER_ROW


def build(ctx):
    hall = D.hall
    column = hall.column
    cl = hall.clerestory
    coll = lib.collection("hall_nave")
    detail = ctx.detail
    marble = materials.get("marble_white")
    ashlar = materials.get("limestone_ashlar")
    bronze = materials.get("bronze")

    columns = {v: orders.column_variant_mesh(column, "ionic", detail, v)
               for v in range(1, VARIANTS_PER_ROW + 1)}
    entablature = orders.entablature_mesh(hall.length, hall.entablature,
                                          width=column.upper_diameter * 1.05, detail=detail)

    # antae: pilasters where the rows meet the end walls (the shell builds the walls)
    anta_key = f"AX_anta_d{detail}_{orders.VERSION}"
    anta = bpy.data.meshes.get(anta_key)
    if anta is None:
        g = geo.anta(width=column.lower_diameter * 0.95, proj=0.75, embed=0.4,
                     height=column.height, base_h=column.base_height, cap_h=0.70,
                     r0=column.lower_diameter / 2, detail=detail)
        anta = orders._mesh(anta_key, g, [marble], smooth_angle=30.0)

    # the clerestory wall (one mesh, the right side turned 180 degrees) with its grilles
    thick = cl.pier_depth
    top = hall.ceiling.clear_height + hall.ceiling.beam_depth
    splay = cl.reveal_splay
    # three lights across, and as many high as keeps each light about 1.1 m tall, as in the
    # first 5.2 m openings: a taller opening gets more lights rather than longer ones
    rim, member = 0.20, 0.12
    high = max(3, round((cl.head - cl.sill - 2 * rim) / 1.15))
    grille, open_fraction = geo.clerestory_grille(cl.opening_width, cl.head - cl.sill, across=3, high=high,
                                                  member=member, rim=rim, deep=0.12)
    wall_geo = geo.clerestory_wall(hall.length, hall.bays, hall.bay, hall.entablature.top, top,
                                   thick, cl.sill, cl.head, cl.opening_width, splay,
                                   rebate=min(0.26, thick * 0.3), grille=grille)
    wall = orders._mesh(f"AX_clerestory_d{detail}_{orders.VERSION}", wall_geo, [ashlar, bronze, marble],
                        smooth_angle=None)
    print(f"[hall_nave] grille 3 x {high} lights, open fraction {open_fraction:.2f}")

    for side, s in (("L", -1.0), ("R", 1.0)):
        x = s * hall.nave_width / 2
        for k in range(1, hall.bays):
            lib.add(f"column_{side}{k:02d}", columns[_variant(k, s)], coll, loc=(x, k * hall.bay, 0.0),
                    rot=(0.0, 0.0, _rot(k + (0 if s < 0 else 13))))
        lib.add(f"entablature_{side}", entablature, coll, loc=(x, 0.0, column.height))
        lib.add(f"anta_{side}0", anta, coll, loc=(x, 0.0, 0.0))
        lib.add(f"anta_{side}1", anta, coll, loc=(x, hall.length, 0.0), rot=(0.0, 0.0, math.pi))
        # the nave face is at local +X: the left wall as built, the right wall turned
        lib.add(f"clerestory_{side}", wall, coll, loc=(x, hall.length / 2, 0.0),
                rot=(0.0, 0.0, 0.0 if s < 0 else math.pi))
