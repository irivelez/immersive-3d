"""The Great Harbour: sea, quay, the Pharos and the city seen from the water.

Blockout stub. Owner: the harbour session.
"""
import math

from .. import lib, materials
from ..config import D, stations


def pharos_position():
    """Where the Pharos stands in the hall frame, from its compass bearing off the quay."""
    site = D.site
    at = stations()
    theta = math.radians(site.pharos.bearing_from_quay - site.hall_axis_azimuth)
    distance = site.pharos.distance_from_quay
    return (math.sin(theta) * distance, at.quay + math.cos(theta) * distance, site.sea_level + 6.0)


def build(ctx):
    site = D.site
    at = stations()
    coll = lib.collection("harbour")

    sea = lib.Boxes().add(-6000, 6000, at.quay - 9000, at.quay + 5, site.sea_level - 30.0, site.sea_level)
    lib.add("sea", sea.mesh("sea", materials.get("sea_water")), coll)
    quay = lib.Boxes().add(-400, 400, at.quay, at.quay + 40.0, site.sea_level - 6.0, site.quay_level)
    lib.add("quay", quay.mesh("quay", materials.get("limestone_rough")), coll)

    x, y, z = pharos_position()
    height = site.pharos.height
    side = site.pharos.base_side
    tower = lib.Boxes()
    tower.add(x - side / 2, x + side / 2, y - side / 2, y + side / 2, z, z + height * 0.55)
    tower.add(x - side * 0.3, x + side * 0.3, y - side * 0.3, y + side * 0.3, z + height * 0.55, z + height * 0.85)
    tower.add(x - side * 0.14, x + side * 0.14, y - side * 0.14, y + side * 0.14, z + height * 0.85, z + height)
    lib.add("pharos", tower.mesh("pharos", materials.get("limestone_ashlar")), coll)
