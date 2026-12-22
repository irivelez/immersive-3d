"""Render the two review photographs on the farm with one S5 scene and meter.

    "$BLENDER" -b -t 8 --factory-startup --python-exit-code 1 \
      -P studio/bake/compare-views.py -- --out "$OUT" [--bake /path/to/bay.json]

When running in parallel with a bake, omit --bake and preserve the measured EV
from views.json for the bake. A finished bake can instead supply its own EV.
"""
import argparse
import hashlib
import json
import pathlib
import sys

import bpy

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from revision import studio_revision
from alexandria import materials, scene
from alexandria.config import D, NS, PRESETS, SHOTS, load_json
from alexandria.look import camera, finish, render


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--bake", type=pathlib.Path)
    parser.add_argument("--only", choices=["hall"], help="architecture-only diagnostic")
    parser.add_argument("--details", action="store_true",
                        help="instead capture the entrance masonry, paving bands and far bronze grille")
    parser.add_argument("--up", action="store_true", help="also capture the clerestory using the S6 lens")
    parser.add_argument("--detail", type=int, choices=[0, 1, 2], default=PRESETS.review.detail)
    parser.add_argument("--samples", type=int, default=PRESETS.review.samples)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.details and args.up:
        parser.error("Use --details separately from the main view set")
    if args.samples <= 0:
        parser.error("Expected a positive sample count")
    args.out.mkdir(exist_ok=True, parents=True)
    return args


def main():
    args = arguments()
    shot = SHOTS.S5_reveal
    overrides = []
    if args.bake:
        bake = load_json(args.bake / "bay.json" if args.bake.is_dir() else args.bake)
        if bake.get("studioRevision", studio_revision()) != studio_revision():
            raise ValueError("Studio sources changed since the bake. Render both again.")
        if (bake.shot != "S5_reveal" or bake.camera != shot.camera or
                bake.clearHeight != D.hall.ceiling.clear_height or
                bake.detail != args.detail or bake.get("only") != args.only):
            raise ValueError("S5 camera, height, detail or module selection differs from the bake")
        overrides.append(f"exposure={bake.exposure}")
    # Some studio modules depend on the camera position at build time. Construct
    # S5 exactly once, then move only the camera, leaving even distant LODs fixed.
    materials.set_texture_k(PRESETS.review.texture_k)
    scene.run(NS(shot="S5_reveal", preset="review", set=overrides, detail=args.detail,
                 only=args.only, samples=args.samples, no_render=True, clay=False, save=None,
                 out=str(args.out / "S5_reveal.jpg")))
    sc = bpy.context.scene
    ctx = NS(shot=shot, seed=shot.get("seed", 7))
    settings = finish.settings(shot)
    record = {
        "studioRevision": studio_revision(), "shot": "S5_reveal", "exposure": sc.view_settings.exposure,
        "clearHeight": D.hall.ceiling.clear_height, "look": sc.view_settings.look,
        "whiteBalance": shot.get("white_balance"), "finish": settings,
        "detail": args.detail, "samples": args.samples, "only": args.only, "textureK": materials.texture_k(),
        "camera": shot.camera, "views": {},
    }
    views = [("s5", shot.camera), ("mid", load_json(HERE / "mid.json"))]
    if args.details:
        views = list(load_json(HERE / "details.json").items())
    if args.up:
        views.append(("up", SHOTS.S6_looking_up.camera))
    for name, lens in views:
        if name != "s5":
            camera.apply(NS(shot=NS(camera=lens)))
        final = args.out / ("S5_reveal.jpg" if name == "s5" else f"{name}.jpg")
        linear = str(final) + ".linear.exr"
        render.output(linear if settings else str(final))
        bpy.ops.render.render(write_still=True)
        if settings:
            render.output(str(final))
            finish.process(ctx, linear, str(final))
        record["views"][name] = {"camera": lens, "file": final.name,
                                 "sha256": hashlib.sha256(final.read_bytes()).hexdigest()}
    (args.out / "views.json").write_text(json.dumps(record, indent=2) + "\n")
    print(f"[bay] {record['clearHeight']} m, {record['exposure']:+.6f} EV, {len(views)} views")


if __name__ == "__main__":
    main()
