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
reader at a table is placed as (figure, "table:NR:45"[, recolour]): at the end nearer the
camera of the props team's nave-edge table on the right (NR) or left (NL) nearest y 45.
Other figures step aside (along the aisle, or away from the nave) from any of the props
team's furniture that would stand in their footprint, so they never stand in a table.

Crowds (CROWDS, per shot) add people cheaply: seeded, so a shot renders the same every time;
every instance shares its figure's mesh. See the note above HALL_CROWD. `--set
people_crowd=0` leaves them out.
"""
import hashlib
import math
import os
import pathlib
import random
import urllib.request

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from .. import lib, materials
from ..config import CACHE

LIBRARY = {
    "file": "cast-v5.blend",
    "url": "https://raw.githubusercontent.com/irivelez/immersive-3d/studio-assets/people/cast-v5.blend",
    "sha256": "9fd50c0349f41aaf055cc433df34a409daa4cb2d70e928401dbc6dcb183347ee",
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

# Crowds: many cheap people, seeded so a shot renders the same every time. Every instance
# shares its figure's mesh (the 7.5 k triangle copy beyond 35 m), so 20 to 60 cost little.
#   area    (x0, y0, x1, y1) at height z: points drawn there, kept clear of furniture and
#           columns, 1.1 m from each other, out of `keep_out` rectangles, beyond the shot's
#           near limit (CROWD_NEAR at least, so never a face close-up) and inside the frame.
#   count   how many; walk: the share walking along `flow` (degrees, either way); pairs: the
#           share standing in twos, talking.
#   seats   instead of an area: that many scholars seated on the props team's stools,
#           facing their tables.
# Dress and skin are drawn per person from CROWD_DRESS and CROWD_PEOPLE; half are mirrored.
CROWD_NEAR = 15.0
NAVE_MIDDLE = (-4.0, -1e4, 4.0, 1e4)          # the clear central 8 m of the nave
CROWD_DRESS = [
    {}, {"linen": OATMEAL}, {"linen": GREY_BROWN}, {"wool_blue": BLUE_GREY}, {"wool_blue": "wool_red"},
    {"wool_blue": "wool_ochre", "linen": OATMEAL}, {"wool_red": "wool_ochre"}, {"wool_red": BLUE_GREY},
    {"wool_ochre": BLUE_GREY, "linen": GREY_BROWN}, {"wool_ochre": "wool_red"}, {"wool_red": "linen"},
    {"wool_blue": "linen", "linen": GREY_BROWN}, {"wool_ochre": "linen", "linen": OATMEAL},
]
CROWD_PEOPLE = [   # (skin, hair) multipliers of the library's skin and hair, as in figures.py
    ((1.12, 1.08, 1.04), (2.6, 2.4, 2.2)), ((1.12, 1.08, 1.04), (3.3, 4.0, 4.4)),
    ((1.30, 1.25, 1.20), (4.0, 4.4, 5.0)), ((0.80, 0.74, 0.68), (1.2, 1.2, 1.2)),
    ((0.95, 0.88, 0.82), (2.6, 2.4, 2.2)), ((0.42, 0.36, 0.32), (1.2, 1.2, 1.2)),
]
STANDERS = ("reader", "priest", "talker_b", "reader", "talker_a")   # not the looker: his cloak is a sack
STRIDERS = ("walker", "walker", "woman")

HALL_CROWD = [
    dict(seats=14, seed=31),                                   # scholars at the reading tables
    dict(area=(4.6, 40.0, 15.2, 150.0), z=FLOOR, count=8, seed=32, walk=0.5, flow=0.0, pairs=0.3,
         keep_out=[NAVE_MIDDLE]),                              # the right aisle and colonnade
    dict(area=(-15.2, 40.0, -4.6, 150.0), z=FLOOR, count=8, seed=33, walk=0.5, flow=0.0, pairs=0.3,
         keep_out=[NAVE_MIDDLE]),                              # the left
    dict(area=(14.45, 30.0, 15.6, 150.0), z=G1, count=2, seed=34, walk=0.3, flow=0.0),
    dict(area=(-15.6, 30.0, -14.45, 150.0), z=G1, count=2, seed=35, walk=0.3, flow=0.0),
    dict(area=(14.45, 30.0, 15.6, 150.0), z=G2, count=2, seed=36, walk=0.3, flow=0.0),
    dict(area=(-15.6, 30.0, -14.45, 150.0), z=G2, count=2, seed=37, walk=0.3, flow=0.0),
]
# S1: men at work on the Pharos island quay, beside the moored ships, at the harbour team's
# places (kit.harbour_city.quay_spots). The camera sees them at 400 to 530 m, about 10 px tall
# at 1080 lines: silhouettes bending to cargo, kneeling at a chest, carrying, talking.
QUAY_WORKERS = ("bender", "kneeler", "walker", "bender", "talker_a", "talker_b", "kneeler", "walker", "priest")
WORK_DRESS = [   # undyed: every wool and the linen in oatmeal or grey-brown
    {"linen": OATMEAL, "wool_ochre": GREY_BROWN, "wool_red": GREY_BROWN, "wool_blue": GREY_BROWN},
    {"linen": GREY_BROWN, "wool_ochre": OATMEAL, "wool_red": OATMEAL, "wool_blue": OATMEAL},
    {"linen": OATMEAL, "wool_ochre": OATMEAL, "wool_red": OATMEAL, "wool_blue": OATMEAL},
    {"linen": GREY_BROWN},
]
CROWDS = {
    # used once "people" is among S1's modules
    "S1_sea_arrival": [dict(spots="island_quay", count=10, seed=0, figures=QUAY_WORKERS, dress=WORK_DRESS)],
    # a few more on the forecourt, crossing to and from the steps
    "S2_forecourt": [dict(area=(-24.0, -71.0, 24.0, -27.0), z=GROUND, count=8, seed=21, walk=0.6,
                          flow=0.0, pairs=0.25)],
    # and in the colonnaded walk, mostly walking its length
    "S3_walk": [dict(area=(-3.6, -198.0, 3.6, -76.0), z=GROUND, count=6, seed=22, walk=0.75,
                     flow=0.0, pairs=0.2, keep_out=[(-0.6, -1e4, 0.6, 1e4)])],   # off the drain
    "S4_threshold": HALL_CROWD,
    "S5_reveal": HALL_CROWD,
    "S7_stacks": [dict(area=(9.0, 60.0, 15.5, 140.0), z=FLOOR, count=6, seed=27, walk=0.5, flow=0.0,
                       pairs=0.3)] + HALL_CROWD,
    "S8_reading_floor": HALL_CROWD + [dict(seats=8, seed=38)],
}

SHOTS = {
    "S1_sea_arrival": [],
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


RUNG = 0.3                         # m between rungs along the props team's ladders (75.5 degree lean)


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


def rung_down(name, heading):
    """The step one rung down the ladder `name`: along the marker's -Z, or from the lean."""
    marker = bpy.data.objects.get(f"climb_{name}")
    if marker is not None:
        return (marker.matrix_world.to_3x3() @ Vector((0.0, 0.0, 1.0))).normalized() * -RUNG
    h = math.radians(heading)
    lean = math.radians(75.5)
    return Vector((-math.sin(h) * math.cos(lean), -math.cos(h) * math.cos(lean), -math.sin(lean))) * RUNG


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


def quay_spots(count, seed):
    """The harbour team's places on the island quay, (x, y, z, heading in radians), or []."""
    try:
        from ..kit import harbour_city
        return list(harbour_city.quay_spots(n=count, seed=seed))
    except Exception as error:
        print(f"[people] no quay places from the harbour kit ({type(error).__name__}: {error})")
        return []


def all_round(cam):
    """True if the camera sees all round it: an equirect panorama (camera.projection, as the
    tour's points use) or a camera with no focal length to bound a frame."""
    return cam.get("projection") == "equirect" or cam.get("focal") is None


def in_frame(p, shot, margin=0.02):
    """True if the point p is inside the shot's frame (16:9, 36 mm horizontal sensor). For a
    camera that sees all round, every point is: its people stand all round it."""
    cam = shot.camera
    if all_round(cam):
        return True
    pos, ahead = Vector(cam.pos), (Vector(cam.look_at) - Vector(cam.pos)).normalized()
    right = ahead.cross(Vector((0.0, 0.0, 1.0))).normalized()
    up = right.cross(ahead)
    d = p - pos
    depth = d.dot(ahead)
    if depth <= 0.5:
        return False
    k = cam.focal / 36.0 / depth
    sx, sy = d.dot(right) * k - cam.get("shift_x", 0.0), d.dot(up) * k - cam.get("shift_y", 0.0)
    return abs(sx) < 0.5 + margin and abs(sy) < 0.28125 + margin


def seat_spots(count, seed, shot, near, taken, ground=None):
    """(x, y, z, heading) on that many of the props team's stools, facing their tables."""
    cam = Vector(shot.camera.pos)
    spots = []
    dressing = bpy.data.collections.get("dressing")
    for stool in (dressing.all_objects if dressing else []):
        if not stool.name.startswith("stool_") or stool.name.count("_") < 2:
            continue
        table = bpy.data.objects.get("table_" + stool.name[len("stool_"):].rsplit("_", 1)[0])
        if table is None:
            continue
        s, c = stool.matrix_world.translation, table.matrix_world.translation
        box = [Vector(v) for v in table.bound_box]
        along = Vector((1.0, 0.0, 0.0)) if (max(v.x for v in box) - min(v.x for v in box)
                                            >= max(v.y for v in box) - min(v.y for v in box)) else Vector((0.0, 1.0, 0.0))
        axis = table.matrix_world.to_3x3() @ along
        axis.z = 0.0
        axis.normalize()
        to_axis = (c - s) - axis * (c - s).dot(axis)
        to_axis.z = 0.0
        if not 0.57 < to_axis.length < 0.77:     # pulled-out stools stay empty
            continue
        if (s - cam).length < near or not in_frame(s + Vector((0, 0, 0.9)), shot):
            continue
        if any((s.x - x) ** 2 + (s.y - y) ** 2 < 0.8 ** 2 for x, y, _ in taken):
            continue
        if ground and not ground.visible(cam, s.x, s.y, s.z, heights=(1.2, 0.85)):
            continue
        face = to_axis.normalized()
        spots.append((s.x, s.y, s.z, math.degrees(math.atan2(face.x, face.y))))
    random.Random(seed).shuffle(spots)
    return spots[:count]


class Ground:
    """Where a crowd can stand, tested against the scene's own geometry (the approach, the
    hall and the props team's dressing): rays straight down find the paving's real height
    (the court and the walk have falls) and anything standing on it in the footprint (a
    table, a step, an altar); the nearest surface at shin, waist and head height finds walls,
    column shafts and palm trunks, and whether the spot is inside one. A ray from the camera
    tells whether a person there would be seen at all (not behind a column or a wall)."""
    CELL = 2.0

    def __init__(self, names=("harbour", "approach", "hall_shell", "hall_nave", "dressing")):
        self.dg = bpy.context.evaluated_depsgraph_get()
        self.grid, self.big, self.trees, self.meshes = {}, [], {}, {}
        seen = set()
        for name in names:
            coll = bpy.data.collections.get(name)
            for obj in (coll.all_objects if coll else []):
                if obj.type != 'MESH' or obj.name in seen or obj.hide_render:
                    continue
                seen.add(obj.name)
                corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
                xs, ys, zs = [c.x for c in corners], [c.y for c in corners], [c.z for c in corners]
                item = (min(xs), min(ys), max(xs), max(ys), min(zs), max(zs), obj)
                i0, i1 = math.floor(item[0] / self.CELL), math.floor(item[2] / self.CELL)
                j0, j1 = math.floor(item[1] / self.CELL), math.floor(item[3] / self.CELL)
                if (i1 - i0 + 1) * (j1 - j0 + 1) > 64:
                    self.big.append(item)
                    continue
                for i in range(i0, i1 + 1):
                    for j in range(j0, j1 + 1):
                        self.grid.setdefault((i, j), []).append(item)

    def near(self, x, y, z0, z1, pad=0.0):
        cell = self.grid.get((math.floor(x / self.CELL), math.floor(y / self.CELL)), [])
        for item in self.big + cell:
            x0, y0, x1, y1, lo, hi, obj = item
            if x0 - pad <= x <= x1 + pad and y0 - pad <= y <= y1 + pad and lo <= z1 and hi >= z0:
                tree = self.tree(obj)
                if tree:
                    yield tree

    def tree(self, obj):
        """(BVH tree in the object's own space, world-to-object, object-to-world, normal matrix)."""
        if obj.name not in self.trees:
            try:
                key = "object " + obj.name if obj.modifiers else obj.data.name   # shared meshes share a tree
                if key not in self.meshes:
                    self.meshes[key] = BVHTree.FromObject(obj, self.dg)
                mw = obj.matrix_world.copy()
                self.trees[obj.name] = (self.meshes[key], mw.inverted(), mw, mw.to_3x3().inverted().transposed())
            except Exception:
                self.trees[obj.name] = None
        return self.trees[obj.name]

    def seen(self, cam, p):
        """True if nothing of the scene's geometry stands between the camera and 0.3 m short of p."""
        d = p - cam
        length = d.length
        if length < 0.5:
            return True
        end = cam + d * ((length - 0.3) / length)
        seg = end - cam
        cells = set()
        steps = int(length) + 1
        for i in range(steps + 1):
            q = cam + seg * (i / steps)
            cells.add((math.floor(q.x / self.CELL), math.floor(q.y / self.CELL)))
        tested = set()
        for cell in [None] + list(cells):
            for x0, y0, x1, y1, lo, hi, obj in (self.big if cell is None else self.grid.get(cell, [])):
                if obj.name in tested:
                    continue
                tested.add(obj.name)
                t0, t1 = 0.0, 1.0           # the segment against the object's box first
                for o, dd, a, b in ((cam.x, seg.x, x0, x1), (cam.y, seg.y, y0, y1), (cam.z, seg.z, lo, hi)):
                    if abs(dd) < 1e-9:
                        if o < a or o > b:
                            t0 = 2.0
                    else:
                        ta, tb = sorted(((a - o) / dd, (b - o) / dd))
                        t0, t1 = max(t0, ta), min(t1, tb)
                    if t0 > t1:
                        break
                if t0 > t1:
                    continue
                tree = self.tree(obj)
                if not tree:
                    continue
                bvh, inv, _, _ = tree
                a, b = inv @ cam, inv @ end
                ab = b - a
                if ab.length > 1e-6 and bvh.ray_cast(a, ab.normalized(), ab.length)[0] is not None:
                    return False
        return True

    def visible(self, cam, x, y, z, heights=(1.55, 1.1, 0.5)):
        return any(self.seen(cam, Vector((x, y, z + h))) for h in heights)

    def top(self, x, y, z0, z1):
        """The highest surface between z0 and z1 straight below (x, y), or None."""
        best = None
        for tree, inv, mw, _ in self.near(x, y, z0, z1):
            a, b = inv @ Vector((x, y, z1)), inv @ Vector((x, y, z0))
            d = b - a
            hit = tree.ray_cast(a, d.normalized(), d.length)[0]
            if hit is not None:
                hz = (mw @ hit).z
                best = hz if best is None else max(best, hz)
        return best

    def floor(self, x, y, z):
        """The paving's height at (x, y) if it is within 0.3 m below or 0.12 m above z, else z."""
        h = self.top(x, y, z - 0.3, z + 0.12)
        return z if h is None else h

    def stand(self, x, y, z, radius=0.25):
        """The height to stand at near (x, y, z), or None if something is in the way."""
        floor = None
        for dx, dy in ((0.0, 0.0), (radius, 0.0), (-radius, 0.0), (0.0, radius), (0.0, -radius)):
            h = self.top(x + dx, y + dy, z - 0.3, z + 1.9)
            if h is not None and h > z + 0.12:
                return None
            if dx == 0.0 and dy == 0.0 and h is not None:
                floor = h
        floor = z if floor is None else floor
        for tree, inv, mw, nm in self.near(x, y, floor, floor + 1.9, pad=radius):
            for up in (0.3, 1.0, 1.7):
                p = Vector((x, y, floor + up))
                loc, normal, _, _ = tree.find_nearest(inv @ p)
                if loc is None:
                    continue
                w = mw @ loc
                if (w - p).length < radius:
                    return None
                n = (nm @ normal).normalized()
                if abs(n.z) < 0.7 and (p - w).dot(n) < 0.0:   # inside a shaft or a trunk
                    return None
        return floor


def crowd_spots(spec, shot, near, ground, taken):
    """[(figure, x, y, z, heading, recolour, mirrored, size)] for one crowd spec."""
    rng = random.Random(spec["seed"])
    x0, y0, x1, y1 = spec["area"]
    level, out = spec.get("z", FLOOR), []
    cam = Vector(shot.camera.pos)
    keep_out = spec.get("keep_out", [])

    def stand(x, y):
        """The floor height at (x, y) if a person can stand there in this shot, else None."""
        if not (x0 <= x <= x1 and y0 <= y <= y1):
            return None
        if any(a <= x <= c and b <= y <= d for a, b, c, d in keep_out):
            return None
        head = Vector((x, y, level + 0.9))
        if (head - cam).length < near or not in_frame(head, shot):
            return None
        if any((x - tx) ** 2 + (y - ty) ** 2 < 1.1 ** 2 and abs(level - tz) < 1.0 for tx, ty, tz in taken):
            return None
        z = ground.stand(x, y, level)
        if z is None or not ground.visible(cam, x, y, z):
            return None
        return z

    def dressed():
        skin, hair = rng.choice(CROWD_PEOPLE)
        return dict(rng.choice(CROWD_DRESS), skin=("skin", skin), hair=("hair", hair))

    tries = 0
    while len(out) < spec["count"] and tries < 40 * spec["count"]:
        tries += 1
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        roll, size = rng.random(), rng.uniform(0.95, 1.04)
        if roll < spec.get("pairs", 0.0) and len(out) + 2 <= spec["count"]:
            a = rng.uniform(0.0, 360.0)
            dx, dy = 0.55 * math.sin(math.radians(a)), 0.55 * math.cos(math.radians(a))
            za, zb = stand(x - dx, y - dy), stand(x + dx, y + dy)
            if za is None or zb is None:
                continue
            out.append(("talker_a", x - dx, y - dy, za, a + rng.uniform(-15, 15), dressed(), False, size))
            out.append(("talker_b", x + dx, y + dy, zb, a + 180.0 + rng.uniform(-15, 15), dressed(), False,
                        rng.uniform(0.95, 1.04)))
            taken += [(x - dx, y - dy, level), (x + dx, y + dy, level)]
            continue
        z = stand(x, y)
        if z is None:
            continue
        if roll < spec.get("pairs", 0.0) + spec.get("walk", 0.0):
            fid = rng.choice(STRIDERS)
            heading = spec.get("flow", 0.0) + rng.choice((0.0, 180.0)) + rng.uniform(-20.0, 20.0)
        else:
            fid = rng.choice(STANDERS)
            heading = rng.uniform(0.0, 360.0)
        out.append((fid, x, y, z, heading, dressed(), rng.random() < 0.5, size))
        taken.append((x, y, level))
    return out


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
    meshes, tones, seats = {}, {}, {}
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
        if obj.get("seat"):
            seats[key] = tuple(obj["seat"])
        bpy.data.objects.remove(obj, do_unlink=True)
    for mat in list(bpy.data.materials):
        if mat.name.startswith("FIG_") and mat.users == 0:
            bpy.data.materials.remove(mat)
    return meshes, tones, seats


def build(ctx):
    listed = TABLES.get(ctx.shot.get("people_table"))
    table = listed or SHOTS.get(ctx.name, HALL)
    crowds = [] if listed or not ctx.shot.get("people_crowd", True) else CROWDS.get(ctx.name, [])
    try:
        if not LIBRARY["sha256"]:
            raise ValueError("no library pinned yet")
        local = ctx.shot.get("people_library")  # --set people_library=PATH: a fresh bake, unpinned
        meshes, tones, seats = load(pathlib.Path(local) if local else library())
    except Exception as error:
        warn(f"could not load the cast library ({error})")
        return
    coll = lib.collection("people")
    cam = Vector(ctx.shot.camera.pos)
    near = ctx.shot.get("people_near", NEAR_LIMIT.get(ctx.name, 0.0))  # --set people_near=0 for close inspections
    placed, skipped, taken = 0, set(), []
    try:
        boxes = obstacles()
    except Exception as error:
        print(f"[people] could not read the furniture ({error}); placing without stepping aside")
        boxes = []
    try:
        ground = Ground()
    except Exception as error:
        print(f"[people] could not read the ground ({type(error).__name__}: {error}); no crowds")
        ground, crowds = None, []

    def put(fid, x, y, z, heading, recolour=None, mirrored=False, size=1.0):
        nonlocal placed
        distance = (Vector((x, y, z + 0.9)) - cam).length
        low = ctx.detail == 0 or distance > LOW_DETAIL_BEYOND
        mesh = meshes.get(fid + "_lo") if low else None
        obj = lib.add(f"person_{placed:02d}_{fid}", mesh or meshes[fid], coll, loc=(x, y, z),
                      rot=(0.0, 0.0, math.radians(180.0 - heading)))
        if mirrored or size != 1.0:
            obj.scale = (-size if mirrored else size, size, size)
        obj.color = (*tones[fid][:3], 1.0)  # the skin tone multiplier, also kept on the object
        for i, name in enumerate(obj.data.get("slots", "").split("|")):
            if recolour and name in recolour and i < len(obj.material_slots):
                target = recolour[name]
                obj.material_slots[i].link = 'OBJECT'
                obj.material_slots[i].material = (toned(*target) if isinstance(target, tuple)
                                                  else materials.get(target))
        taken.append((x, y, z))
        placed += 1

    for entry in table:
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
            if not entry[1].startswith("table:"):   # a climber: down the ladder until his head is in the frame
                step = rung_down(entry[1], heading)
                at = next((Vector((x, y, z)) + step * k for k in range(5)
                           if in_frame(Vector((x, y, z + 1.62)) + step * k, ctx.shot, margin=0.0)), None)
                if at is None:
                    print(f"[people] {fid} on {entry[1]}: his head is out of the frame; not placed")
                    continue
                if (at - Vector((x, y, z))).length > 0.01:
                    print(f"[people] {fid} on {entry[1]}: {round((at - Vector((x, y, z))).length / RUNG)} rungs lower, "
                          "so his head is in the frame")
                x, y, z = at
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
        if ground and not marked:
            z = ground.floor(x, y, z)      # on the paving as laid (the court and the walk have falls)
        distance = (Vector((x, y, z + 0.9)) - cam).length
        if distance < near and not marked:
            print(f"[people] {fid} at ({x}, {y}) is {distance:.1f} m from the camera; skipped (limit {near} m)")
            continue
        put(fid, x, y, z, heading, more[0] if more else None)
    hand = placed
    crowd_near = max(near, CROWD_NEAR)
    for spec in crowds:
        before = placed
        try:
            if "spots" in spec:   # someone else's places: the harbour team's quay
                rng = random.Random(spec["seed"])
                for x, y, z, _ in quay_spots(spec["count"], spec["seed"]):
                    fid = rng.choice(spec["figures"])
                    if fid not in meshes:
                        skipped.add(fid)
                        continue
                    # side-on to the camera, towards the ships or the land: a profile reads best at 10 px
                    heading = (math.degrees(math.atan2(x - cam.x, y - cam.y)) + rng.choice((-90.0, 90.0))
                               + rng.uniform(-20.0, 20.0))
                    skin, hair = rng.choice(CROWD_PEOPLE)
                    put(fid, x, y, z, heading, dict(rng.choice(spec["dress"]), skin=("skin", skin), hair=("hair", hair)),
                        mirrored=rng.random() < 0.5, size=rng.uniform(0.95, 1.04))
            elif "seats" in spec:
                if "sitter" not in meshes:
                    skipped.add("sitter")
                    continue
                sx, sy = seats.get("sitter", (0.0, 0.0))
                rng = random.Random(spec["seed"])
                for x, y, z, heading in seat_spots(spec["seats"], spec["seed"], ctx.shot, crowd_near, taken,
                                                   ground):
                    t = math.radians(180.0 - heading)   # the stool's centre is at (sx, sy) in the figure
                    ox, oy = sx * math.cos(t) - sy * math.sin(t), sx * math.sin(t) + sy * math.cos(t)
                    skin, hair = rng.choice(CROWD_PEOPLE)
                    put("sitter", x - ox, y - oy, z, heading,
                        dict(rng.choice(CROWD_DRESS), skin=("skin", skin), hair=("hair", hair)),
                        mirrored=abs(sx) < 0.03 and rng.random() < 0.5)
            else:
                for fid, x, y, z, heading, recolour, mirrored, size in crowd_spots(spec, ctx.shot, crowd_near,
                                                                                    ground, taken):
                    if fid in meshes:
                        put(fid, x, y, z, heading, recolour, mirrored, size)
                    else:
                        skipped.add(fid)
        except Exception as error:
            print(f"[people] crowd {spec.get('seed')}: {type(error).__name__}: {error}")
        print(f"[people] crowd {spec.get('seed')}: {placed - before} of {spec.get('count', spec.get('seats'))}")
    note = f"; not in the library yet: {', '.join(sorted(skipped))}" if skipped else ""
    print(f"[people] {placed} figures ({hand} placed by hand, {placed - hand} in crowds) "
          f"from {LIBRARY['file']}{note}")
