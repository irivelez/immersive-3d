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
# Other shot files kept by their own teams; their keys starting with "_" are notes.
for _extra in ("tour.json",):
    if (STUDIO / "shots" / _extra).exists():
        SHOTS.update({k: v for k, v in load_json(STUDIO / "shots" / _extra).items() if not k.startswith("_")})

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


def niches():
    """The roll cupboards of the aisle walls: a list of NS(side, bay, level, tier, x, y0, y1, z0, z1, depth, cell).

    `side` is -1 for the left wall and +1 for the right. `x` is the inner face of that
    wall; the niche is recessed `depth` into it. There is one niche per structural bay,
    centred between the columns, and two tiers per storey: the ground floor (level 0)
    and the two galleries (levels 1 and 2). `cell` is the size of one pigeonhole.
    The shell cuts these recesses; the props fill them. Both read this list.
    """
    hall = D.hall
    niche = hall.aisle.niche
    face = hall.nave_width / 2 + hall.aisle_width
    floors = [0.0] + list(hall.aisle.gallery_levels)
    found = []
    for side in (-1, 1):
        for bay in range(hall.bays):
            centre = (bay + 0.5) * hall.bay
            for level, floor in enumerate(floors):
                for tier in range(2):
                    z0 = floor + niche.first_sill + tier * niche.tier_height
                    found.append(NS(side=side, bay=bay, level=level, tier=tier, x=side * face,
                                    y0=centre - niche.bay_width / 2, y1=centre + niche.bay_width / 2,
                                    z0=z0, z1=z0 + niche.tier_height, depth=niche.depth, cell=niche.cell))
    return found
