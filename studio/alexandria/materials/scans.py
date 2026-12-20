"""Scanned texture sets: where they are on disk, at which resolution, and their mean values.

studio/scripts/fetch_assets.py downloads them into studio/.cache/assets/<id>/<res>/<map>.jpg.
The resolution follows the preset's texture_k, read from the command line build.py was
given (materials.get takes no context), or from AX_TEXTURE_K, or set_texture_k().

Each set is normalised in the shader to the director's albedo target, so we need its mean
colour, roughness and height. calibration.json holds them, measured on the 1k maps by
studio/scripts/material_board.py --calibrate; a set missing there is measured when loaded
(small images only) or assumed neutral.
"""
import json
import os
import pathlib
import sys

import bpy

from ..config import CACHE, PRESETS, STUDIO

ROOT = CACHE / "assets"
HERE = pathlib.Path(__file__).resolve().parent
_texture_k = None
_measured = {}


def set_texture_k(k):
    global _texture_k
    _texture_k = int(k)


def texture_k():
    if _texture_k:
        return _texture_k
    if os.environ.get("AX_TEXTURE_K"):
        return int(os.environ["AX_TEXTURE_K"])
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    for i, arg in enumerate(argv):
        name = argv[i + 1] if arg == "--preset" and i + 1 < len(argv) else (
            arg.split("=", 1)[1] if arg.startswith("--preset=") else None)
        if name in PRESETS:
            return int(PRESETS[name].texture_k)
    return 1


def manifest():
    try:
        return {a["id"]: a for a in json.loads((STUDIO / "assets" / "manifest.json").read_text())["assets"]}
    except Exception:
        return {}


def calibration():
    try:
        return json.loads((HERE / "calibration.json").read_text())
    except Exception:
        return {}


def find(asset_id):
    """{map: path} of the best resolution on disk for this set, or None. Needs the colour map.

    AX_NO_SCANS=1 forces the procedural versions (quick looks, or a pod with no network)."""
    if os.environ.get("AX_NO_SCANS"):
        return None
    k = texture_k()
    order = [k] + sorted((r for r in (1, 2, 4, 8) if r < k), reverse=True) + [r for r in (1, 2, 4, 8) if r > k]
    for r in order:
        folder = ROOT / asset_id / f"{r}k"
        if (folder / "color.jpg").exists():
            if r != k:
                _warn_once(f"{asset_id}: no {k}k maps on disk, using {r}k")
            return {m: folder / f"{m}.jpg" for m in ("color", "rough", "height", "normal")
                    if (folder / f"{m}.jpg").exists()}
    _warn_once(f"{asset_id}: not downloaded (run studio/scripts/fetch_assets.py); procedural instead")
    return None


_warned = set()


def _warn_once(message):
    if message not in _warned:
        _warned.add(message)
        print(f"[materials] warning: {message}")


def image(path, colour):
    img = bpy.data.images.load(str(path), check_existing=True)
    try:
        img.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
    except Exception:
        try:
            img.colorspace_settings.is_data = not colour
        except Exception:
            pass
    return img


def _measure(img, colour):
    """Mean of an image, linear for colour maps. Only for images up to 2k: 4k would cost seconds."""
    key = (img.filepath, colour)
    if key in _measured:
        return _measured[key]
    w, h = img.size
    if not w or w * h > 2048 * 2048:
        return None
    import numpy
    px = numpy.empty(w * h * img.channels, dtype=numpy.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, img.channels)[:, :3]
    if colour:   # pixels of a byte image come back as the stored sRGB values
        px = numpy.where(px <= 0.04045, px / 12.92, ((px + 0.055) / 1.055) ** 2.4)
    mean = [float(v) for v in px.mean(axis=0)]
    _measured[key] = mean
    return mean


def stats(asset_id, images):
    """Mean colour (linear RGB), roughness and height of a set."""
    known = calibration().get(asset_id, {})
    out = {}
    for m, default in (("color", [0.5, 0.5, 0.5]), ("rough", 0.5), ("height", 0.5)):
        if m in known:
            out[m] = known[m]
            continue
        value = _measure(images[m], m == "color") if m in images else None
        if value is None:
            value = default
        elif m != "color":
            value = sum(value) / 3.0
        out[m] = value
    return out
