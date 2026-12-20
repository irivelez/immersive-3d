"""Blender entry point: build one shot and render it.

    blender --background --factory-startup --python studio/scripts/build.py -- --shot S5_reveal --preset draft

Use studio/scripts/render, which installs the pinned Blender first.
"""
import argparse
import pathlib
import sys

STUDIO = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(STUDIO))

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--shot", default="S5_reveal", help="a key of studio/shots/shots.json")
parser.add_argument("--preset", default="draft", help="draft, review or final")
parser.add_argument("--out", help="image path; the extension picks the format (.jpg, .png, .exr)")
parser.add_argument("--save", help="also save the built scene to this .blend")
parser.add_argument("--no-render", action="store_true", help="build only")
parser.add_argument("--only", help="comma-separated module groups to build instead of the shot's own")
parser.add_argument("--clay", action="store_true", help="override every material with neutral clay")
parser.add_argument("--detail", type=int, choices=(0, 1, 2), help="geometry detail, overriding the preset's")
parser.add_argument("--samples", type=int, help="samples per pixel, overriding the preset's")
parser.add_argument("--scale", type=float, help="fraction of 3840 x 2160, overriding the preset's (0.25 is 960 x 540)")
parser.add_argument("--set", action="append", default=[], metavar="PATH=VALUE",
                    help="override a shot value, e.g. --set sun.elevation=57 --set camera.focal=35")
args = parser.parse_args(argv)

from alexandria import scene  # noqa: E402

scene.run(args)
