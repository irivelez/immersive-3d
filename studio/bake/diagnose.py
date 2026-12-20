"""Controlled Cycles test. Keep UVs, S5 metering, world, sample count and seed fixed."""
import pathlib
import sys

import bpy
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bake
from incident import receiver_boundaries


def measure(args, sc, obj, suffix):
    sc.cycles.seed = 7
    bake.bake(args, sc, obj, args.size, suffix)
    image = bpy.data.images.load(str(args.out / f"light{suffix}.exr"))
    pixels = np.empty(args.size * args.size * image.channels, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1, image.channels)[:, :3]
    bpy.data.images.remove(image)
    return rgb


def main():
    args = bake.arguments()
    args.raw = True
    args.margin = 1
    sc, _ = bake.build(args)
    obj, _ = bake.prepare(bake.geometry(), args.size, args.margin)
    original = measure(args, sc, obj, "-box")
    haze = bpy.data.objects["AX_haze"]
    haze.hide_render = True
    empty = measure(args, sc, obj, "-empty")
    haze.hide_render = False
    with receiver_boundaries([obj]):
        corrected = measure(args, sc, obj, "-cavity")
    valid = (original.mean(axis=1) > .001) & (original.mean(axis=1) < 2)
    for name, data in [("empty", empty), ("cavity", corrected)]:
        change = np.abs(data - original)
        print(f"[check] {name}: changed {(change > 0).mean():.5f}, "
              f"mean absolute delta {change[valid].mean():.5f}, "
              f"interior ratio {data[valid].sum() / original[valid].sum():.5f}")


main()
