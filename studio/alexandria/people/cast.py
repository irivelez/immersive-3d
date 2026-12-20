"""The scholars and visitors who give the rooms their scale.

The figures are generated, posed, dressed by cloth simulation and baked to static meshes by
`people/make/bake_cast.py` on the farm (its docstring says how to rebuild). The baked library is a
.blend on the orphan branch `studio-assets`; `build` downloads it once into
studio/.cache/people/, checks its SHA-256, appends the figures and places them per shot from
the tables below. If anything fails, the people are skipped with one printed warning.

Placement: (figure, x, y, z, heading) in the hall frame, metres. `heading` is the direction
the figure faces, in degrees clockwise from +Y seen from above: 0 faces down the nave, 90
faces +X, 180 faces the entrance.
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
    "file": "cast-v1.blend",
    "url": "https://raw.githubusercontent.com/irivelez/immersive-3d/studio-assets/people/cast-v1.blend",
    "sha256": "c6574556746efc2d144218be75d5b0acbee328bd7ba945b348d462b7d110e591",
}

FLOOR, GROUND = 0.0, -2.4          # hall floor; forecourt and walk (D.approach.podium_height below)
G1, G2 = 7.2, 14.2                 # gallery floors (D.hall.aisle.gallery_levels)
BAL = 14.75                        # |x| just inside the gallery balustrades (aisle face 16.5 - depth 2.2 + 0.45)
NEAR_LIMIT = {"S5_reveal": 18.0, "S6_looking_up": 18.0, "S8_reading_floor": 18.0}
LOW_DETAIL_BEYOND = 35.0           # metres from the camera; farther figures use the decimated mesh

# The hall at work: distant people are the scale. Shared by every shot inside the hall.
HALL = [
    ("walker", 0.35, 45.0, FLOOR, 2),            # the one walker on the axis of the reveal
    ("talker_a", -4.7, 40.4, FLOOR, 68),         # two in quiet conversation, left of the axis
    ("talker_b", -3.85, 41.15, FLOOR, 238),
    ("reader", 4.4, 69.5, FLOOR, 205),
    ("looker", -3.1, 73.0, FLOOR, 12),
    ("seated", -12.2, 58.6, FLOOR, 118),         # left aisle, on a stool
    ("kneeler", 15.05, 86.4, FLOOR, 92),         # right aisle, at a low chest by the wall
    ("priest", -5.0, 99.5, FLOOR, 172),
    ("walker", 3.2, 102.5, FLOOR, 186),
    ("scribe", 5.6, 121.0, FLOOR, 250),
    ("reader", -3.4, 141.5, FLOOR, 96),
    ("woman", 3.6, 138.0, FLOOR, 8),
    ("walker", -11.6, 117.0, FLOOR, 182),        # left aisle, far
    ("reacher", 15.55, 51.8, FLOOR, 90),         # right aisle, at the cupboards
    ("reader", -BAL, 64.8, G1, 90),              # lower galleries, by the balustrade
    ("talker_a", BAL, 92.1, G1, 268),
    ("looker", -BAL, 124.0, G1, 80),
    ("reader", -BAL - 0.1, 108.0, G2, 95),       # upper galleries
    ("walker", BAL + 0.3, 75.5, G2, 0),
    ("priest", BAL, 131.0, G2, 262),
]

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
    ] + HALL,
    "S5_reveal": HALL,
    "S6_looking_up": HALL,
    "S7_stacks": [
        ("reacher", 15.35, 74.3, FLOOR, 88),     # 9.3 m from the camera, three-quarter back
        ("walker", 12.7, 92.0, FLOOR, 4),        # one more further down the aisle
    ] + [h for h in HALL if h[0] not in ("reacher",)],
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


def load(path):
    """Append the baked figures; return {name: mesh} with the studio's own materials."""
    with bpy.data.libraries.load(str(path), link=False) as (src, dst):
        dst.objects = [name for name in src.objects if name.startswith("fig_")]
    meshes, tones = {}, {}
    for obj in dst.objects:
        if obj is None:
            continue
        mesh = obj.data
        for i, mat in enumerate(mesh.materials):
            if mat and mat.name.startswith("FIG_"):
                name = mat.name[4:].split(".")[0]
                try:
                    mesh.materials[i] = materials.get(name)
                except KeyError:
                    pass
        key = obj.name[4:]
        meshes[key] = mesh
        tones[key] = tuple(obj.get("skin_tone", (0.5, 0.3, 0.2)))
        bpy.data.objects.remove(obj, do_unlink=True)
    for mat in list(bpy.data.materials):
        if mat.name.startswith("FIG_") and mat.users == 0:
            bpy.data.materials.remove(mat)
    return meshes, tones


def build(ctx):
    table = SHOTS.get(ctx.name, HALL)
    try:
        if not LIBRARY["sha256"]:
            raise ValueError("no library pinned yet")
        meshes, tones = load(library())
    except Exception as error:
        warn(f"could not load the cast library ({error})")
        return
    coll = lib.collection("people")
    cam = Vector(ctx.shot.camera.pos)
    near = ctx.shot.get("people_near", NEAR_LIMIT.get(ctx.name, 0.0))  # --set people_near=0 for close inspections
    placed, skipped = 0, set()
    for n, (fid, x, y, z, heading) in enumerate(table):
        if fid not in meshes:
            skipped.add(fid)
            continue
        where = Vector((x, y, z))
        distance = (where + Vector((0, 0, 0.9)) - cam).length
        if distance < near:
            print(f"[people] {fid} at ({x}, {y}) is {distance:.1f} m from the camera; skipped (limit {near} m)")
            continue
        low = ctx.detail == 0 or distance > LOW_DETAIL_BEYOND
        mesh = meshes.get(fid + "_lo") if low else None
        obj = lib.add(f"person_{n:02d}_{fid}", mesh or meshes[fid], coll, loc=(x, y, z),
                      rot=(0.0, 0.0, math.radians(180.0 - heading)))
        obj.color = (*tones[fid][:3], 1.0)  # skin tone, for a skin material that reads Object Info > Color
        placed += 1
    note = f"; not in the library yet: {', '.join(sorted(skipped))}" if skipped else ""
    print(f"[people] {placed} figures from {LIBRARY['file']}{note}")
