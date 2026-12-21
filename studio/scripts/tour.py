"""Blender entry point for the look-around tour: render one point of studio/shots/tour.json
as a full-sphere (equirectangular) panorama and derive the sizes the browser streams.

    $BLENDER --background --factory-startup --python studio/scripts/tour.py -- \\
        --shot P06_inside --preset final --samples 256 --width 4096 --out $OUT

Writes OUT/<shot>-<size>.jpg for the full width and every size in --derive (default
2048 and 512), each twice as wide as high, plus OUT/<shot>.json with what was rendered.
The point is built and lit exactly as build.py builds a shot; only the frame differs.

The frame is rendered a little wider than the full circle (--pad pixels each side) so the
glow of the finish wraps across the seam behind the viewer, then cropped to 360 degrees.
On the farm (the line runs on a pod at the root of a checkout of the pushed commit):

    studio/farm/run 'python3 studio/scripts/fetch_assets.py --preset final && \\
      $BLENDER --background --factory-startup --python-exit-code 1 \\
      --python studio/scripts/tour.py -- --shot P06_inside --preset final --samples 256 --out $OUT'
"""
import argparse
import json
import math
import pathlib
import sys
import time

STUDIO = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(STUDIO))

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("--shot", required=True, help="a point of studio/shots/tour.json, e.g. P06_inside")
parser.add_argument("--preset", default="final", help="draft, review or final (samples, detail, textures)")
parser.add_argument("--out", required=True, help="folder for the images")
parser.add_argument("--width", type=int, default=4096, help="full width in pixels; the height is half")
parser.add_argument("--derive", default="2048,512", help="smaller widths to derive, comma-separated")
parser.add_argument("--quality", type=int, default=86, help="JPEG quality of the full and derived images")
parser.add_argument("--pad", type=int, default=128, help="pixels rendered past the seam on each side")
parser.add_argument("--keep-png", action="store_true", help="keep the uncropped 8-bit PNG")
parser.add_argument("--only", help="comma-separated module groups to build instead of the point's own")
parser.add_argument("--clay", action="store_true", help="override every material with neutral clay")
parser.add_argument("--detail", type=int, choices=(0, 1, 2), help="geometry detail, overriding the preset's")
parser.add_argument("--samples", type=int, help="samples per pixel, overriding the preset's")
parser.add_argument("--set", action="append", default=[], metavar="PATH=VALUE", help="override a point value")
args = parser.parse_args(argv)

import bpy  # noqa: E402
import numpy  # noqa: E402

from alexandria import scene  # noqa: E402
from alexandria.config import SHOTS  # noqa: E402
from alexandria.look import render  # noqa: E402

if (SHOTS.get(args.shot) or {}).get("camera", {}).get("projection") != "equirect":
    raise SystemExit(f"{args.shot!r} is not an equirect point of studio/shots/tour.json")

width, height, pad = args.width, args.width // 2, args.pad
out = pathlib.Path(args.out)
out.mkdir(parents=True, exist_ok=True)
full_png = out / f"{args.shot}-full.png"
info = {"shot": args.shot, "preset": args.preset, "width": width, "height": height}

# scene.run builds, lights, aims and renders exactly as build.py does. Two of its steps are
# wrapped: after the render settings, the frame becomes 2:1 plus the overscan; and the
# finished frame is written as an 8-bit PNG, so the only lossy step is the JPEGs below.
_apply, _output = render.apply, render.output


def apply(ctx, path):
    _apply(ctx, path)
    camera = bpy.context.scene.camera.data
    half = math.pi * (width + 2 * pad) / width
    for name, value in (("longitude_min", -half), ("longitude_max", half),
                        ("latitude_min", -math.pi / 2), ("latitude_max", math.pi / 2)):
        owner = camera if hasattr(camera, name) else camera.cycles   # moved to the camera in 4.x
        setattr(owner, name, value)
    settings = bpy.context.scene.render
    settings.resolution_x, settings.resolution_y = width + 2 * pad, height
    info.update(device=ctx.device, samples=bpy.context.scene.cycles.samples,
                exposure=round(bpy.context.scene.view_settings.exposure, 3))
    print(f"[tour] {width} x {height} equirectangular, {pad} px past the seam each side")


def output(path):
    _output(path)
    if str(path).lower().endswith(".png"):
        bpy.context.scene.render.image_settings.color_depth = '8'


render.apply, render.output = apply, output

started = time.time()
scene.run(argparse.Namespace(shot=args.shot, preset=args.preset, out=str(full_png), save=None, no_render=False,
                             only=args.only, clay=args.clay, detail=args.detail, samples=args.samples,
                             scale=None, set=args.set))
info["seconds"] = round(time.time() - started, 1)


def save_jpeg(rgba, path, quality):
    h, w = rgba.shape[:2]
    image = bpy.data.images.new(path.stem, w, h, alpha=False)
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = 'JPEG'
    image.filepath_raw = str(path)
    try:
        image.save(filepath=str(path), quality=quality)
    except TypeError:                       # an older signature: the default quality
        image.save()
    bpy.data.images.remove(image)
    print(f"[tour] {path.name}: {w} x {h}, {path.stat().st_size / 1e6:.2f} MB")


# 8-bit images read and write their bytes as they are (no colour conversion).
source = bpy.data.images.load(str(full_png))
w, h = source.size
pixels = numpy.empty(w * h * 4, dtype=numpy.float32)
source.pixels.foreach_get(pixels)
bpy.data.images.remove(source)
rgba = pixels.reshape(h, w, 4)[:, pad:pad + width].copy()
rgba[:, :, 3] = 1.0
del pixels
files = {}
for size in [width] + [int(s) for s in args.derive.split(",") if s and int(s) < width]:
    factor = width // size
    small = rgba if factor == 1 else rgba.reshape(height // factor, factor, size, factor, 4).mean(axis=(1, 3))
    path = out / f"{args.shot}-{size}.jpg"
    save_jpeg(numpy.ascontiguousarray(small, dtype=numpy.float32), path, args.quality if size >= 1024 else 80)
    files[size] = {"file": path.name, "bytes": path.stat().st_size}
info["files"] = files
if not args.keep_png:
    full_png.unlink()
(out / f"{args.shot}.json").write_text(json.dumps(info, indent=1) + "\n")
print(f"[tour] done in {time.time() - started:.1f} s: {json.dumps(info)}")
