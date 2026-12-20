"""Material board: test pieces per material under the hall's sun and sky.

    $BLENDER --background --factory-startup --python studio/scripts/material_board.py -- \
        --materials marble_white,paving_marble,cedar,limestone_ashlar --out $OUT/board.jpg

Each material gets a wall slab with a sphere, a bevelled cube and a short fluted drum in
front of it, on a floor of paving_marble. The camera looks at the lit faces; the sky and
the metered exposure are the shot pipeline's own (look/light.py, look/render.py), with the
hall sun's elevation and colour but turned to fall across the pieces.

--calibrate PATH measures every downloaded scan (1k maps) and writes their mean linear
colour, roughness and height: the numbers materials/calibration.json holds.
--strict makes a material error raise instead of falling back, to see the traceback.
"""
import argparse
import json
import math
import os
import pathlib
import sys

STUDIO = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(STUDIO))

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--materials", default="marble_white,paving_marble,cedar,limestone_ashlar")
parser.add_argument("--out", default=str(STUDIO / "out" / "board.jpg"))
parser.add_argument("--k", type=int, default=1, help="texture size in thousands of pixels")
parser.add_argument("--scale", type=float, default=1 / 3, help="fraction of 3840 x 2160")
parser.add_argument("--samples", type=int, default=96)
parser.add_argument("--elevation", type=float, default=50.0)
parser.add_argument("--azimuth", type=float, default=15.0, help="compass; 15 puts the sun behind-left of the camera")
parser.add_argument("--close", action="store_true", help="frame the middle station from 2.5 m")
parser.add_argument("--calibrate", help="write mean values of every scan on disk to this JSON")
parser.add_argument("--strict", action="store_true")
args = parser.parse_args(argv)
if args.strict:
    os.environ["AX_MATERIALS_STRICT"] = "1"

import bmesh  # noqa: E402
import bpy  # noqa: E402

from alexandria import lib, materials  # noqa: E402
from alexandria.config import PRESETS, SHOTS, NS, ns  # noqa: E402
from alexandria.look import light, render  # noqa: E402
from alexandria.materials import library, scans  # noqa: E402


def calibrate(path):
    found = {}
    for asset_id in sorted(scans.manifest()):
        folder = scans.ROOT / asset_id / "1k"
        if not (folder / "color.jpg").exists():
            print(f"[board] calibrate: {asset_id} not on disk")
            continue
        images = {m: scans.image(folder / f"{m}.jpg", m == "color") for m in ("color", "rough", "height")
                  if (folder / f"{m}.jpg").exists()}
        entry = {}
        for m, img in images.items():
            mean = scans._measure(img, m == "color")
            entry[m] = [round(v, 4) for v in mean] if m == "color" else round(sum(mean) / 3.0, 4)
        lum = sum(c * w for c, w in zip(entry["color"], (0.2126, 0.7152, 0.0722)))
        entry["luminance"] = round(lum, 4)
        found[asset_id] = entry
        print(f"[board] calibrate {asset_id}: {entry}")
    pathlib.Path(path).write_text(json.dumps(found, indent=1, sort_keys=True) + "\n")


def fluted(name, radius, height, flutes, material, segments=8):
    bm = bmesh.new()
    n = flutes * segments
    rings = []
    for z in (0.0, height):
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            depth = 0.035 * radius * math.sin(math.pi * (i % segments) / segments)
            ring.append(bm.verts.new(((radius - depth) * math.cos(a), (radius - depth) * math.sin(a), z)))
        rings.append(ring)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[1])
    return lib.finish(bm, name, material, smooth_angle=50)


def cube(name, size, material):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=size)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, size / 2))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.004, segments=2, affect='EDGES')
    return lib.finish(bm, name, material)


def sphere(name, radius, material):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=radius)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, radius))
    return lib.finish(bm, name, material, smooth_angle=80)


def main():
    if args.calibrate:
        lib.reset()
        calibrate(args.calibrate)
    lib.reset()
    materials.set_texture_k(args.k)
    names = [n for n in args.materials.split(",") if n]
    coll = lib.collection("board")
    spacing = 2.7
    floor = lib.Boxes().add(-30, 30, -30, 30, -0.3, 0.0).mesh("floor", materials.get("paving_marble"))
    lib.add("floor", floor, coll)
    for i, name in enumerate(names):
        mat = materials.get(name)
        x = (i - (len(names) - 1) / 2) * spacing
        slab = lib.Boxes().add(-1.15, 1.15, 0.9, 1.2, 0.0, 2.5).mesh(f"slab_{name}", mat)
        lib.add(f"slab_{name}", slab, coll, loc=(x, 0, 0))
        lib.add(f"sphere_{name}", sphere(f"sphere_{name}", 0.3, mat), coll, loc=(x - 0.78, 0.1, 0))
        lib.add(f"cube_{name}", cube(f"cube_{name}", 0.5, mat), coll, loc=(x, -0.05, 0), rot=(0, 0, 0.45))
        lib.add(f"drum_{name}", fluted(f"drum_{name}", 0.3, 0.85, 20, mat), coll, loc=(x + 0.8, 0.2, 0))
        asset = library.RECIPES.get(name, {}).get("asset")
        found = scans.find(asset) if asset else None
        print(f"[board] {name}: {'scan ' + str(found['color'].parent) if found else 'procedural'}")

    total = 0
    for img in bpy.data.images:                    # what Cycles will hold: bytes per pixel by channels
        if img.source != 'FILE':
            continue
        w, h = img.size
        per = 1 if img.channels == 1 else 4
        total += w * h * per
        print(f"[board] image {img.name}: {w}x{h}, {img.channels} channels, {img.depth} bit -> {w * h * per / 2**20:.0f} MiB")
    print(f"[board] textures for these materials: {total / 2**20:.0f} MiB at texture_k {args.k}")

    shot = ns(dict(SHOTS["S5_reveal"]))
    shot.sun = NS(elevation=args.elevation, azimuth=args.azimuth)
    shot.haze = 0.0
    shot.finish = False                            # judge the materials without glow, vignette and grain
    preset = ns(dict(PRESETS["draft"]))
    preset.scale, preset.samples = args.scale, args.samples
    ctx = NS(name="board", shot=shot, preset=preset, detail=2, groups=["board"], clay=False, seed=7)
    light.apply(ctx)

    cam_data = bpy.data.cameras.new("board_cam")
    cam_data.sensor_width = 36.0
    if args.close:
        cam_data.lens = 50.0
        cam = lib.add("board_cam", cam_data, coll, loc=(0.4, -2.6, 1.0))
        lib.look_at(cam, (0.0, 0.6, 0.55))
    else:
        cam_data.lens = 26.0
        width = spacing * max(len(names), 1)
        cam = lib.add("board_cam", cam_data, coll, loc=(0.0, -0.9 * width - 1.0, 1.7))
        lib.look_at(cam, (0.0, 0.7, 0.85))
    bpy.context.scene.camera = cam
    pathlib.Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    render.apply(ctx, args.out)
    bpy.ops.render.render(write_still=True)
    print(f"[board] wrote {args.out}")


main()
