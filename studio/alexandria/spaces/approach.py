"""The way in: the colonnaded walk, the forecourt, the podium steps and the porch.

Blockout stub. Owner: the approach session.
"""
import math

from .. import lib, materials
from ..config import D, stations
from ..kit import orders


def build(ctx):
    hall, approach, walk = D.hall, D.approach, D.walk
    at = stations()
    coll = lib.collection("approach")
    outer = hall.nave_width / 2 + hall.aisle_width + hall.wall_thickness
    ground = at.ground
    stone = materials.get("limestone_rough")

    # porch: a row of the colossal order across the front, its entablature and a roof slab
    column = orders.column_mesh(hall.column, "ionic", ctx.detail)
    count = approach.porch_columns
    for k in range(count):
        x = -outer + k * (2 * outer / (count - 1))
        lib.add(f"porch_column_{k}", column, coll, loc=(x, at.porch_front, 0.0))
    entablature = orders.entablature_mesh(2 * outer, hall.entablature,
                                          width=hall.column.upper_diameter * 1.05, detail=ctx.detail)
    lib.add("porch_entablature", entablature, coll,
            loc=(-outer, at.porch_front, hall.column.height), rot=(0.0, 0.0, -math.pi / 2))
    masses = lib.Boxes()
    masses.add(-outer, outer, at.porch_front - 1.0, -hall.wall_thickness, hall.entablature.top,
               hall.entablature.top + 0.8)
    # podium and steps
    masses.add(-outer, outer, at.porch_front - 2.0, -hall.wall_thickness, ground, 0.0)
    risers = round(approach.podium_height / approach.step_rise)
    for i in range(risers):
        y1 = at.porch_front - 2.0 - i * approach.step_tread
        masses.add(-outer, outer, y1 - approach.step_tread, y1, ground,
                   -(i + 1) * approach.step_rise)
    lib.add("porch_masses", masses.mesh("porch_masses", stone), coll)

    # forecourt and walk paving
    paving = lib.Boxes()
    half_court = approach.forecourt.width / 2
    paving.add(-half_court, half_court, at.forecourt_far, at.steps_foot, ground - 0.5, ground)
    half_walk = walk.width / 2 + 6.0
    paving.add(-half_walk, half_walk, at.quay, at.forecourt_far, ground - 0.5, ground)
    lib.add("paving", paving.mesh("paving", materials.get("paving_limestone")), coll)

    # the walk: two Doric colonnades with their entablatures
    doric = orders.column_mesh(walk.column, "doric", ctx.detail)
    bays = round(walk.length / walk.bay)
    run = orders.entablature_mesh(walk.length, walk.entablature,
                                  width=walk.column.upper_diameter * 1.1, style="doric", detail=ctx.detail)
    for side, x in (("L", -walk.width / 2), ("R", walk.width / 2)):
        for k in range(bays + 1):
            lib.add(f"walk_column_{side}{k:02d}", doric, coll,
                    loc=(x, at.walk_far + k * walk.bay, ground))
        lib.add(f"walk_entablature_{side}", run, coll, loc=(x, at.walk_far, ground + walk.column.height))
