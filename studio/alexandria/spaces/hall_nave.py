"""The nave elevation: the two colossal colonnades, their entablatures and the clerestory.

Blockout stub. Owner: the orders session.
"""
from .. import lib, materials
from ..config import D
from ..kit import orders


def build(ctx):
    hall = D.hall
    column = hall.column
    clerestory = hall.clerestory
    coll = lib.collection("hall_nave")
    top = hall.ceiling.clear_height + hall.ceiling.beam_depth
    half_pier = clerestory.pier_depth / 2
    side_pier = (hall.bay - clerestory.opening_width) / 2

    column_mesh = orders.column_mesh(column, "ionic", ctx.detail)
    entablature = orders.entablature_mesh(hall.length, hall.entablature,
                                          width=column.upper_diameter * 1.05, detail=ctx.detail)
    for side, x in (("L", -hall.nave_width / 2), ("R", hall.nave_width / 2)):
        for k in range(1, hall.bays):
            lib.add(f"column_{side}{k:02d}", column_mesh, coll, loc=(x, k * hall.bay, 0.0))
        lib.add(f"entablature_{side}", entablature, coll, loc=(x, 0.0, column.height))

        wall = lib.Boxes()
        wall.add(x - half_pier, x + half_pier, 0, hall.length, hall.entablature.top, clerestory.sill)
        wall.add(x - half_pier, x + half_pier, 0, hall.length, clerestory.head, top)
        for k in range(hall.bays + 1):  # a pier on every bay line; openings sit between columns
            y0 = max(0.0, k * hall.bay - side_pier)
            y1 = min(hall.length, k * hall.bay + side_pier)
            wall.add(x - half_pier, x + half_pier, y0, y1, clerestory.sill, clerestory.head)
        lib.add(f"clerestory_{side}", wall.mesh(f"clerestory_{side}", materials.get("limestone_ashlar")), coll)
