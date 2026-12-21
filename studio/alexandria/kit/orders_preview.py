"""Preview for the orders team: build a shot as if the porch and the Doric stoas already used
the corner columns and the weathered variants, before their owner adopts them.

    $BLENDER --background --factory-startup --python studio/alexandria/kit/orders_preview.py -- \
        --shot S2_forecourt --preset draft --out $OUT/S2_forecourt.jpg

Run it on the farm with studio/farm/run. For this one run it wraps lib.add and
orders.column_mesh; it changes no file. The porch's front corners get corner_column_mesh,
the return columns a quarter turn (volutes facing out), and every walk_column_* and
court_column_* the variant that orders.variant_of gives it.
"""
import math
import pathlib
import re
import runpy
import sys

STUDIO = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(STUDIO))

from alexandria import lib  # noqa: E402
from alexandria.config import D  # noqa: E402
from alexandria.kit import orders  # noqa: E402

ROWS = {"L": 0, "R": 1, "O": 2}
_add = lib.add
_column_mesh = orders.column_mesh
_specs = {}


def column_mesh(spec, style="ionic", detail=0):
    mesh = _column_mesh(spec, style, detail)
    _specs[mesh.name] = (spec, style, detail)
    return mesh


def add(name, data, coll, loc=(0.0, 0.0, 0.0), rot=(0.0, 0.0, 0.0), scale=(1.0, 1.0, 1.0)):
    info = _specs.get(getattr(data, "name", None))
    if info is not None:
        spec, style, detail = info
        m = re.match(r"(?:walk|court)_column_([LRO])(\d+)$", name)
        if m and style == "doric":
            data = orders.column_variant_mesh(spec, "doric", detail,
                                              orders.variant_of(int(m.group(2)), ROWS[m.group(1)]))
        corner = D.approach.porch.corner_axis
        if re.match(r"porch_column_\d+$", name) and abs(abs(loc[0]) - corner) < 0.01:
            data = orders.corner_column_mesh(spec, detail, 1 if loc[0] > 0 else -1)
        if name.startswith("porch_return_"):
            rot = (0.0, 0.0, math.pi / 2)
    return _add(name, data, coll, loc=loc, rot=rot, scale=scale)


if __name__ == "__main__":
    orders.column_mesh = column_mesh
    lib.add = add
    runpy.run_path(str(STUDIO / "scripts" / "build.py"), run_name="__main__")
