"""The shell of the great hall: floor, aisle walls and galleries, ceilings, the entrance
wall with the great door and the far wall with the great window.

Blockout stub. Owner: the shell session.
"""
from .. import lib, materials
from ..config import D


def build(ctx):
    hall = D.hall
    coll = lib.collection("hall_shell")
    length = hall.length
    t = hall.wall_thickness
    nave = hall.nave_width / 2                      # x of the column axis
    inner = nave + hall.aisle_width                 # inner face of the aisle wall
    outer = inner + t
    top = hall.ceiling.clear_height + hall.ceiling.beam_depth
    half_pier = hall.clerestory.pier_depth / 2

    floor = lib.Boxes().add(-outer, outer, -t, length + t, -0.6, 0.0)
    lib.add("floor", floor.mesh("floor", materials.get("paving_marble")), coll)

    walls = lib.Boxes()
    for s in (-1, 1):
        walls.add(s * inner, s * outer, -t, length + t, 0.0, hall.aisle.clear_height + 2.0)
        # aisle roof slab, from the clerestory wall to the outer wall
        walls.add(s * (nave - half_pier), s * outer, 0.0, length, hall.aisle.clear_height,
                  hall.aisle.clear_height + 0.6)
    door_w, door_h = hall.entrance.door_width / 2, hall.entrance.door_height
    walls.add(-outer, -door_w, -t, 0.0, 0.0, top)
    walls.add(door_w, outer, -t, 0.0, 0.0, top)
    walls.add(-door_w, door_w, -t, 0.0, door_h, top)
    far = hall.far_end
    win = far.window_width / 2
    walls.add(-outer, -win, length, length + t, 0.0, top)
    walls.add(win, outer, length, length + t, 0.0, top)
    walls.add(-win, win, length, length + t, 0.0, far.window_sill)
    walls.add(-win, win, length, length + t, far.window_head, top)
    lib.add("walls", walls.mesh("walls", materials.get("limestone_ashlar")), coll)

    ceiling = lib.Boxes()
    ceiling.add(-nave - half_pier, nave + half_pier, -t, length + t, top, top + 0.4)
    count = round(length / hall.ceiling.coffer_module)
    for i in range(count + 1):
        y = i * length / count
        ceiling.add(-nave + half_pier, nave - half_pier, y - 0.35, y + 0.35, hall.ceiling.clear_height, top)
    for x in (-5.4, -2.7, 0.0, 2.7, 5.4):
        ceiling.add(x - 0.3, x + 0.3, 0.0, length, hall.ceiling.clear_height + 0.45, top)
    lib.add("nave_ceiling", ceiling.mesh("nave_ceiling", materials.get("cedar")), coll)

    galleries = lib.Boxes()
    for s in (-1, 1):
        for level in hall.aisle.gallery_levels:
            galleries.add(s * (inner - hall.aisle.gallery_depth), s * inner, 0.0, length, level - 0.3, level)
    lib.add("galleries", galleries.mesh("galleries", materials.get("wood_dark")), coll)
