"""Shared configuration: dimensions, shots, paths and quality presets.

Nothing here imports bpy, so plain Python tools can read the same numbers.
"""
import json
import pathlib

STUDIO = pathlib.Path(__file__).resolve().parents[1]
CACHE = STUDIO / ".cache"
OUT = STUDIO / "out"


class NS(dict):
    """A dict whose keys also read as attributes: D.hall.column.height."""

    def __getattr__(self, key):
        try:
            return self[key]
        except KeyError:
            raise AttributeError(key) from None

    def __setattr__(self, key, value):
        self[key] = value


def ns(value):
    if isinstance(value, dict):
        return NS({k: ns(v) for k, v in value.items()})
    if isinstance(value, list):
        return [ns(v) for v in value]
    return value


def load_json(path):
    return ns(json.loads(pathlib.Path(path).read_text()))


D = load_json(STUDIO / "dimensions.json")
SHOTS = load_json(STUDIO / "shots" / "shots.json")

# The frame is 3840 x 2160 times `scale`.
#   draft   640 x 360   runs on a CPU in well under a minute; no haze
#   review  1920 x 1080 for look development on a GPU
#   final   3840 x 2160
# `detail` lets a module thin its geometry for drafts: 0 coarse, 1 normal, 2 everything.
# `texture_k` is the texture resolution to load, in thousands of pixels.
PRESETS = ns({
    "draft":  {"scale": 1 / 6, "samples": 48,   "noise": 0.05,  "volumes": False, "bounces": 6,  "texture_k": 1, "detail": 0},
    "review": {"scale": 0.5,   "samples": 384,  "noise": 0.02,  "volumes": True,  "bounces": 10, "texture_k": 2, "detail": 1},
    "final":  {"scale": 1.0,   "samples": 1536, "noise": 0.008, "volumes": True,  "bounces": 12, "texture_k": 4, "detail": 2},
})


def stations():
    """Y coordinates (hall frame) of the places along the approach, derived from D.

    porch_front   axis line of the porch columns
    steps_foot    where the podium steps meet the forecourt
    forecourt_far the far (north) edge of the forecourt, where the walk ends
    walk_far      the north end of the colonnaded walk
    quay          the quay edge at the harbour
    """
    hall, approach, walk = D.hall, D.approach, D.walk
    porch_front = -(hall.wall_thickness + hall.entrance.porch_depth)
    risers = round(approach.podium_height / approach.step_rise)
    steps_foot = porch_front - 2.0 - risers * approach.step_tread
    forecourt_far = steps_foot - approach.forecourt.depth
    walk_far = forecourt_far - walk.length
    return NS(porch_front=porch_front, steps_foot=steps_foot, forecourt_far=forecourt_far,
              walk_far=walk_far, quay=walk_far - 40.0, ground=-approach.podium_height)
