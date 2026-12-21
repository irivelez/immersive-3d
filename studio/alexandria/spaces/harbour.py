"""The Great Harbour: the sea, the Pharos, the shore and city seen from the water, the
ships, and the deck of the visitor's own ship.

Owner: the harbour session. The pieces live in kit/harbour_*.py:
  harbour_sea      spectral ocean on a mesh graded around the camera
  harbour_pharos   the lighthouse on its walled platform and rock
  harbour_city     quay, landing stair, warehouses, stoas, royal quarter, city, island
  harbour_ships    moored and anchored ships, and the visitor's deck (foreground)
  harbour_masonry  walls with real openings, prisms, ledges

Evidence, analogy and invention are labelled in each file. The landing stair rises from
the quay (D.site.quay_level) to the colonnaded walk (stations().ground) and ends at
y = stations().walk_far, where the approach session's work begins.
"""
import math
import time

from .. import lib
from ..config import D, stations


def pharos_position():
    """Where the Pharos stands in the hall frame, from its compass bearing off the quay."""
    site = D.site
    at = stations()
    theta = math.radians(site.pharos.bearing_from_quay - site.hall_axis_azimuth)
    distance = site.pharos.distance_from_quay
    return (math.sin(theta) * distance, at.quay + math.cos(theta) * distance, site.sea_level + 6.0)


def build(ctx):
    from ..kit import harbour_city, harbour_pharos, harbour_sea, harbour_ships

    at = stations()
    coll = lib.collection("harbour")
    groups = set(ctx.get("groups", []))
    timings = []

    def step(name, fn, *args):
        t0 = time.time()
        fn(*args)
        timings.append(f"{name} {time.time() - t0:.1f} s")

    step("sea", harbour_sea.build, ctx, coll, at)
    if ctx.preset.volumes and not ctx.clay and ctx.shot.get("mist", 0.0) > 0.0:
        step("mist", harbour_sea.mist, ctx, coll, at)
    step("pharos", harbour_pharos.build, ctx, coll, pharos_position())
    step("city", harbour_city.build, ctx, coll, at, "hall" in groups, "approach" in groups)
    step("ships", harbour_ships.build, ctx, coll, at)
    # the visitor's own ship only when the camera is out on the water (shot key deck.show
    # overrides), so shots from the shore that include the harbour get no rail in frame
    at_sea = float(ctx.shot.camera.pos[1]) < at.quay - 10.0
    if ctx.shot.get("deck", {}).get("show", at_sea):
        step("deck", harbour_ships.foreground, ctx, coll)
    print("[harbour] " + ", ".join(timings))
