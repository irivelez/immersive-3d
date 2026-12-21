"""One repeating linear luminance channel per architectural scan."""
import hashlib
from pathlib import Path

import numpy as np

if __package__:
    from .dressing import _grain
else:  # bake.py adds studio/bake to sys.path on the farm
    from dressing import _grain


SIZE = 512
MATERIALS = ("marble_white", "paving_marble", "limestone_ashlar", "cedar")


def _encode(scans, recipes, provenance):
    records = scans.manifest()
    calibration = scans.calibration()
    pixels = np.empty((SIZE, SIZE, 4), dtype=np.uint8)
    kit = {}
    for channel, material in enumerate(MATERIALS):
        recipe = recipes[material]
        ident = recipe["asset"]
        record = records[ident]
        used = provenance[material]
        paths = scans.find(ident)
        if (record["licence"] != "CC0-1.0" or used["license"] != record["licence"]
                or used["id"] != ident or not paths or used["resolution"] != paths["color"].parent.name):
            raise ValueError(f"Missing, mismatched or unlicensed scan for {material}")
        image = scans.image(paths["color"], True)
        w, h = image.size
        rgb = np.empty((h, w, image.channels), dtype=np.float32)
        image.pixels.foreach_get(rgb.ravel())
        pixels[:, :, channel] = _grain(rgb, calibration[ident]["luminance"], SIZE)
        tile = recipe.get("tile") or record["real_size_m"]
        kit["AX_" + material] = [channel, tile, recipe["contrast"]]
    return pixels.tobytes(), kit


def pack(directory, manifest):
    """Attach to a fresh bake with the same loaded scans. No render required."""
    from alexandria.materials import library, scans

    data, kit = _encode(scans, library.RECIPES, manifest["scans"])
    path = Path(directory) / "grain.bin"
    with path.open("xb") as output:
        output.write(data)
    manifest["grain"] = kit
    manifest["assets"]["grain"] = dict(
        file=path.name, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
        source="studio/alexandria/materials and studio/assets/manifest.json", license="CC0-1.0")
    return manifest
