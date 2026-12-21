"""The scholars and visitors who give the rooms their scale.

The figures are generated, posed, dressed by cloth simulation and baked to static meshes by
`people/make/bake_cast.py` on the farm (its docstring says how to rebuild). The baked library is a
.blend on the orphan branch `studio-assets`; `build` downloads it once into
studio/.cache/people/, checks its SHA-256, appends the figures and places them per shot from
the tables below. If anything fails, the people are skipped with one printed warning.

Placement: (figure, x, y, z, heading[, recolour]) in the hall frame, metres. `heading` is the
direction the figure faces, in degrees clockwise from +Y seen from above: 0 faces down the
nave, 90 faces +X, 180 faces the entrance. `recolour` maps material names for that one
placement, e.g. {"wool_blue": "wool_ochre"}, or to a toned copy, e.g. {"linen": ("linen",
(0.62, 0.56, 0.47))}, so an instance of a figure can wear other cloth.

A climber is placed as (figure, marker): he stands on the props team's `climb_<marker>` empty,
facing its +X (into the wall); while a ladder has no marker yet, CLIMBS gives its feet. A
reader at a table is placed as (figure, "table:NR:45"[, recolour]): at the end, nearer the camera, of the
props team's nave-edge table on the right (NR) or left (NL) nearest y 45. Other figures step
aside (along the aisle, or away from the nave) from any of the props team's furniture that
would stand in their footprint, so they never stand in a table or stool.
"""
import hashlib
import math
import os
import pathlib
import urllib.request

import bpy
from mathutils import Vector

from .. import lib, materials
from ..config import CACHE

LIBRARY = {
    "file": "cast-v4.blend",
    "url": "https://raw.githubusercontent.com/irivelez/immersive-3d/studio-assets/people/cast-v4.blend",
    "sha256": "354e0ec0071d52a3ea1b22b69ae9d0ddc44d7aa061acec23d19a46d0df91c64c",
}

FLOOR, GROUND = 0.0, -2.4          # hall floor; forecourt and walk (D.approach.podium_height below)
G1, G2 = 7.2, 14.2                 # gallery floors (D.hall.aisle.gallery_levels)
BAL = 14.75                        # |x| just inside the gallery balustrades (aisle face 16.5 - depth 2.2 + 0.45)
PARAPET = 14.55                    # |x| standing at the gallery parapet, where the nave can see them
NEAR_LIMIT = {"S5_reveal": 18.0, "S6_looking_up": 18.0, "S8_reading_floor": 18.0}
LOW_DETAIL_BEYOND = 35.0           # metres from the camera; farther figures use the decimated mesh

# The props team's ladders: the climber's feet on climb_<name> and the heading into the wall,
# used while the marker itself is not in the scene but its ladder is.
CLIMBS = {
    "R13_0": (15.37, 73.59, 1.99, 90.0),     # right aisle, bay 13 (S7), rung 7
    "L10_2": (-15.50, 57.40, 15.89, 270.0),  # left upper gallery, bay 10 (S8), rung 6
}
FOOTPRINT = 0.3                    # m: clear radius a standing figure needs round its feet
TOUCHING = {"reacher", "kneeler", "climber"}   # meant to touch the casework, a chest, a ladder
GREY_BROWN_HAIR = ("hair", (3.3, 4.0, 4.4))     # the v4 bake of the seated man has white hair

# Undyed cloth is not white: oatmeal, grey-brown and faded blue-grey are the library's own linen
# and wool with their albedo multiplied (see toned()).
OATMEAL = ("linen", (0.86, 0.80, 0.68))
GREY_BROWN = ("linen", (0.62, 0.56, 0.47))
BLUE_GREY = ("wool_blue", (1.7, 1.5, 1.05))

# The reveal, after the director's paintover and the scale reviews: a few people, each a scale
# cue, at the nearest column bases and in the sun, the central 8 m of the nave left clear.
# Camera at (1.4, 4, 1.6) looking down +Y. In the 36 m hall the 62 degree sun comes through
# the left clerestory and lands right of centre, x about 4 to 6.5, one pool per bay centred
# near y = 5.4 k - 6.2 (about 2.6 m long): 26.2, 31.6, 37.0, ... 74.8.
REVEAL = [
    ("reader", 6.25, 26.7, FLOOR, 250, {"wool_blue": "wool_ochre", "linen": OATMEAL}),
    #   23 m: reading at the edge of the pool by the right-row column at (8, 27)
    ("talker_a", -6.3, 29.4, FLOOR, 60),         # 26 m: two talking by the left-row column at (-8, 27)
    ("talker_b", -5.55, 30.25, FLOOR, 232, {"linen": GREY_BROWN}),
    ("walker", 5.0, 31.4, FLOOR, 6, {"wool_ochre": BLUE_GREY}),
    #   28 m: walking away down the nave through the shaft that makes the pool at y 31.6
    ("looker", 4.6, 38.6, FLOOR, 330, {"linen": OATMEAL}),
    #   35 m: three-quarter back at the far edge of the pool at y 37, head turned to his left
    ("woman", 4.3, 74.0, FLOOR, 352),            # 70 m: the lapis reader walking away through
                                                 # the pool at y 74.8
    ("reader", 5.4, 76.6, FLOOR, 215, {"wool_blue": BLUE_GREY}),   # 73 m: reading in that pool
    ("bender", "table:NR:45"),                    # bent over the end of a reading table
    ("walker", -4.6, 100.0, FLOOR, 2),           # walking away down the nave, rolls under his arm
    ("priest", -4.8, 128.0, FLOOR, 20),
    ("talker_a", PARAPET, 92.0, G1, 268),        # at the gallery parapets
    ("reader", -PARAPET, 108.0, G2, 95, {"wool_blue": "linen"}),
]

# The hall at work, for the shots that see more of it (S7, S8): the reveal's people plus others
# reading, talking and fetching rolls, on the gallery decks too. The lapis woman is one person.
HALL = REVEAL + [
    ("seated", -12.2, 58.6, FLOOR, 118, {"hair": GREY_BROWN_HAIR}),   # left aisle, on a stool
    ("reacher", 16.0, 51.8, FLOOR, 90),          # right aisle, a hand in a pigeonhole of bay 9
    ("looker", -4.8, 82.0, FLOOR, 12, {"linen": GREY_BROWN}),
    ("kneeler", 15.05, 86.4, FLOOR, 92),         # right aisle, at a low chest by the wall
    ("walker", 4.6, 92.5, FLOOR, 186),
    ("walker", -11.6, 117.0, FLOOR, 182),        # left aisle, far
    ("seated", 5.6, 121.0, FLOOR, 250, {"hair": GREY_BROWN_HAIR}),
    ("reader", -4.6, 141.5, FLOOR, 96, {"wool_blue": "wool_red"}),
    ("talker_b", PARAPET, 62.0, G2, 270, {"linen": OATMEAL}),   # gallery decks
    ("reader", PARAPET, 66.5, G1, 268, {"wool_blue": "wool_ochre"}),
    ("looker", -PARAPET, 124.0, G1, 80),
    ("walker", PARAPET, 75.5, G2, 0),
    ("priest", PARAPET, 131.0, G2, 262),
    ("climber", "L10_2"),                        # up the ladder on the left upper gallery
    ("bender", "table:NL:64", {"wool_ochre": "wool_red"}),
]

# Looking up: tiny people at the left upper gallery's parapet give the vault its height.
# (Camera at (1.5, 58, 1.6) toward (-4.5, 76, 30); the lower gallery is below the frame there.)
LOOKING_UP = [
    ("reader", -PARAPET, 66.0, G2, 95, {"wool_blue": "linen"}),
    ("talker_a", -PARAPET, 72.5, G2, 70),
]

# Every figure 18 m from the reveal camera (x 1.4, y 4), for judging them as the frames will:
#   studio/farm/try S5_reveal draft -- --scale 0.5 --set people_table=lineup
LINEUP = [(fid, -5.0 + 1.4 * i, 22.0, FLOOR, heading) for i, (fid, heading) in enumerate((
    ("reader", 180), ("walker", 20), ("talker_a", 135), ("talker_b", 225), ("looker", 180),
    ("priest", 180), ("reacher", 90), ("woman", 0), ("seated", 160), ("kneeler", 200)))]
TABLES = {"lineup": LINEUP}

SHOTS = {
    "S2_forecourt": [
        ("walker", -6.2, -50.5, GROUND, 14),
        ("woman", -1.8, -37.0, GROUND, 4),
        ("talker_a", 6.4, -43.0, GROUND, 78),
        ("talker_b", 7.25, -42.6, GROUND, 252),
        ("priest", 12.5, -34.0, GROUND, 344),
        ("reader", -11.0, -31.5, GROUND, 160),
    ],
    "S3_walk": [
        ("walker", 1.9, -171.0, GROUND, 1),
        ("woman", -2.3, -158.0, GROUND, 358),
        ("talker_a", -3.1, -139.0, GROUND, 72),
        ("talker_b", -2.25, -138.5, GROUND, 250),
        ("priest", 2.9, -124.0, GROUND, 4),
    ],
    "S4_threshold": [
        ("walker", -0.95, 7.6, FLOOR, 8),        # two silhouettes inside the door
        ("looker", 1.35, 10.8, FLOOR, 356),
    ] + REVEAL,
    "S5_reveal": REVEAL,
    "S6_looking_up": LOOKING_UP,
    "S7_stacks": [
        ("climber", "R13_0"),                    # half-way up the bay 13 ladder, 8.7 m from the
                                                 # camera, seen from behind
        ("reacher", 16.0, 77.6, FLOOR, 92),      # bay 14: a hand in a pigeonhole, 12.6 m
        ("walker", 12.7, 92.0, FLOOR, 4),        # one more further down the aisle
    ] + [h for h in HALL if h[0] not in ("reacher", "climber")],
    "S8_reading_floor": HALL,
}


def warn(message):
    print(f"[people] WARNING: {message}; the shot is built without people")


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def library():
    """Path of the verified library in studio/.cache/people/, downloading it if needed."""
    folder = CACHE / "people"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / LIBRARY["file"]
    if path.exists() and sha256(path) == LIBRARY["sha256"]:
        return path
    tmp = folder / f".{LIBRARY['file']}.{os.getpid()}.part"
    request = urllib.request.Request(LIBRARY["url"], headers={"User-Agent": "alexandria-studio"})
    with urllib.request.urlopen(request, timeout=120) as response, open(tmp, "wb") as handle:
        while True:
            chunk = response.read(1 << 20)
            if not chunk:
                break
            handle.write(chunk)
    found = sha256(tmp)
    if found != LIBRARY["sha256"]:
        tmp.unlink()
        raise ValueError(f"{LIBRARY['file']} has SHA-256 {found}, expected {LIBRARY['sha256']}")
    os.replace(tmp, path)
    return path


def toned(name, tone):
    """The studio material `name` with its albedo multiplied by tone (r, g, b).

    A derived copy of the library's own material (so `skin` keeps its subsurface and
    variation): one per tone, shared by every figure of that tone."""
    base = materials.get(name)
    tone = tuple(round(float(c), 3) for c in tone[:3])
    if tone == (1.0, 1.0, 1.0):
        return base
    key = f"{base.name}_tone_" + "_".join(f"{c:.2f}" for c in tone)
    mat = bpy.data.materials.get(key)
    if mat:
        return mat
    mat = base.copy()
    mat.name = key
    tree = mat.node_tree
    for bsdf in [n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED']:
        sock = bsdf.inputs["Base Color"]
        mix = tree.nodes.new("ShaderNodeMix")
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs["Factor"].default_value = 1.0
        a = next(i for i in mix.inputs if i.identifier == "A_Color")
        b = next(i for i in mix.inputs if i.identifier == "B_Color")
        out = next(o for o in mix.outputs if o.identifier == "Result_Color")
        b.default_value = (*tone, 1.0)
        if sock.links:
            tree.links.new(sock.links[0].from_socket, a)
        else:
            a.default_value = tuple(sock.default_value)
        tree.links.new(out, sock)
    return mat


def climb_spot(name):
    """(x, y, z, heading) for a climber on the ladder `name`, or None if there is no such ladder."""
    marker = bpy.data.objects.get(f"climb_{name}")
    if marker is not None:
        m = marker.matrix_world
        into = m.to_3x3() @ Vector((1.0, 0.0, 0.0))
        p = m.translation
        return p.x, p.y, p.z + 0.015, math.degrees(math.atan2(into.x, into.y))  # soles on the rung
    if bpy.data.objects.get(f"ladder_{name}") is not None and name in CLIMBS:
        x, y, z, heading = CLIMBS[name]
        return x, y, z + 0.015, heading
    return None


def table_spot(spec, cam):
    """(x, y, z, heading) 0.30 m beyond the camera's end of the table that `spec` names."""
    _, side, near_y = spec.split(":")
    tables = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(f"table_{side}")]
    if not tables:
        return None
    table = min(tables, key=lambda o: abs(o.matrix_world.translation.y - float(near_y)))
    box = [Vector(c) for c in table.bound_box]
    lo = Vector((min(c.x for c in box), min(c.y for c in box), 0.0))
    hi = Vector((max(c.x for c in box), max(c.y for c in box), 0.0))
    along = Vector((1.0, 0.0, 0.0)) if hi.x - lo.x >= hi.y - lo.y else Vector((0.0, 1.0, 0.0))
    half = max(hi.x - lo.x, hi.y - lo.y) / 2
    m = table.matrix_world
    centre = m @ ((lo + hi) / 2)
    axis = m.to_3x3() @ along
    axis.z = 0.0
    axis.normalize()
    ends = [centre + axis * (half + 0.30), centre - axis * (half + 0.30)]
    end = min(ends, key=lambda p: (p - cam).length)
    face = centre - end
    return end.x, end.y, m.translation.z, math.degrees(math.atan2(face.x, face.y))


def obstacles():
    """World footprints (x0, y0, x1, y1, z0, z1) of the things a figure must not stand in: the
    props team's furniture under 3 m across (tables, stools, lamp stands, boxes, ladders)."""
    boxes = []
    dressing = bpy.data.collections.get("dressing")
    for obj in (dressing.all_objects if dressing else []):
        if obj.type != 'MESH':
            continue
        corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        xs, ys, zs = [c.x for c in corners], [c.y for c in corners], [c.z for c in corners]
        if max(xs) - min(xs) < 3.0 and max(ys) - min(ys) < 3.0:
            boxes.append((min(xs), min(ys), max(xs), max(ys), min(zs), max(zs)))
    return boxes


def clear_spot(x, y, z, boxes):
    """(x, y), or the nearest spot along the aisle or away from the nave where nothing stands."""
    def free(px, py):
        return not any(x0 - FOOTPRINT < px < x1 + FOOTPRINT and y0 - FOOTPRINT < py < y1 + FOOTPRINT
                       and z0 < z + 1.7 and z1 > z + 0.05 for x0, y0, x1, y1, z0, z1 in boxes)
    if free(x, y):
        return x, y
    out = 1.0 if x >= 0 else -1.0   # never toward the clear middle of the nave
    for dy in (0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.0, -2.0, 2.5, -2.5, 3.0, -3.0):
        for dx in (0.0, 0.5 * out, 1.0 * out):
            if free(x + dx, y + dy):
                return x + dx, y + dy
    return None


def load(path):
    """Append the baked figures; return {name: mesh} with the studio's own materials."""
    with bpy.data.libraries.load(str(path), link=False) as (src, dst):
        dst.objects = [name for name in src.objects if name.startswith("fig_")]
    meshes, tones = {}, {}
    for obj in dst.objects:
        if obj is None:
            continue
        mesh = obj.data
        mesh["slots"] = "|".join(m.name[4:].split(".")[0] if m and m.name.startswith("FIG_") else ""
                                 for m in mesh.materials)  # library material name per slot
        tone = {"skin": obj.get("skin_tone", (1.0, 1.0, 1.0)), "hair": obj.get("hair_tone", (1.0, 1.0, 1.0))}
        for i, mat in enumerate(mesh.materials):
            if mat and mat.name.startswith("FIG_"):
                name = mat.name[4:].split(".")[0]
                try:
                    mesh.materials[i] = toned(name, tone[name]) if name in tone else materials.get(name)
                except KeyError:
                    pass
        key = obj.name[4:]
        meshes[key] = mesh
        tones[key] = tuple(obj.get("skin_tone", (1.0, 1.0, 1.0)))
        bpy.data.objects.remove(obj, do_unlink=True)
    for mat in list(bpy.data.materials):
        if mat.name.startswith("FIG_") and mat.users == 0:
            bpy.data.materials.remove(mat)
    return meshes, tones


def build(ctx):
    table = TABLES.get(ctx.shot.get("people_table")) or SHOTS.get(ctx.name, HALL)
    try:
        if not LIBRARY["sha256"]:
            raise ValueError("no library pinned yet")
        local = ctx.shot.get("people_library")  # --set people_library=PATH: a fresh bake, unpinned
        meshes, tones = load(pathlib.Path(local) if local else library())
    except Exception as error:
        warn(f"could not load the cast library ({error})")
        return
    coll = lib.collection("people")
    cam = Vector(ctx.shot.camera.pos)
    near = ctx.shot.get("people_near", NEAR_LIMIT.get(ctx.name, 0.0))  # --set people_near=0 for close inspections
    placed, skipped = 0, set()
    try:
        boxes = obstacles()
    except Exception as error:
        print(f"[people] could not read the furniture ({error}); placing without stepping aside")
        boxes = []
    for n, entry in enumerate(table):
        fid = entry[0]
        if fid not in meshes:
            skipped.add(fid)
            continue
        if isinstance(entry[1], str):   # on a marked ladder, or at a table: placed there for this shot
            try:
                spot = table_spot(entry[1], cam) if entry[1].startswith("table:") else climb_spot(entry[1])
            except Exception as error:
                spot = None
                print(f"[people] {fid} at {entry[1]}: {error}")
            if spot is None:
                print(f"[people] {fid}: no {entry[1]} in this scene; not placed")
                continue
            (x, y, z, heading), more, marked = spot, list(entry[2:3]), True
        else:
            x, y, z, heading, *more = entry[1:]
            marked = False
            if fid not in TOUCHING:
                spot = clear_spot(x, y, z, boxes)
                if spot is None:
                    print(f"[people] {fid} at ({x}, {y}): no clear spot near; not placed")
                    continue
                if spot != (x, y):
                    print(f"[people] {fid} stepped from ({x}, {y}) to ({spot[0]:.2f}, {spot[1]:.2f}), clear of furniture")
                x, y = spot
        where = Vector((x, y, z))
        distance = (where + Vector((0, 0, 0.9)) - cam).length
        if distance < near and not marked:
            print(f"[people] {fid} at ({x}, {y}) is {distance:.1f} m from the camera; skipped (limit {near} m)")
            continue
        low = ctx.detail == 0 or distance > LOW_DETAIL_BEYOND
        mesh = meshes.get(fid + "_lo") if low else None
        obj = lib.add(f"person_{n:02d}_{fid}", mesh or meshes[fid], coll, loc=(x, y, z),
                      rot=(0.0, 0.0, math.radians(180.0 - heading)))
        obj.color = (*tones[fid][:3], 1.0)  # the skin tone multiplier, also kept on the object
        recolour = more[0] if more else {}
        for i, name in enumerate(obj.data.get("slots", "").split("|")):
            if name in recolour and i < len(obj.material_slots):
                target = recolour[name]
                obj.material_slots[i].link = 'OBJECT'
                obj.material_slots[i].material = (toned(*target) if isinstance(target, tuple)
                                                  else materials.get(target))
        placed += 1
    note = f"; not in the library yet: {', '.join(sorted(skipped))}" if skipped else ""
    print(f"[people] {placed} figures from {LIBRARY['file']}{note}")
